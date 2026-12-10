import { serveDir } from "@std/http/file-server";

import { ViteServer } from "../../vite/vite.server.js";
import { UniversalHttpAdapter } from "../../http/index.js";
import { isSSRRequest } from "../../vite/vite.utils.js";

import type { DenoMiddleware } from "./deno.types.js";

const adapter = new UniversalHttpAdapter();
const vite = new ViteServer();

/**
 * Handles requests through Vite's development middleware.
 *
 * Vite expects Node.js HTTP objects, so the Web request
 * is converted through the universal HTTP adapter.
 */
async function handleDevelopment(
  request: Request,
): Promise<Response | undefined> {
  const server = await vite.getServer();

  if (!server) {
    throw new Error("Vite development server is unavailable.");
  }

  const context = await adapter.adaptNode(request);

  if (!context.response) {
    throw new Error("Unable to create a Web response context.");
  }

  try {
    server.middlewares(context.req, context.res, context.next);
  } catch (error) {
    context.next(error);
  }

  return context.response;
}

/**
 * Serves compiled client assets using Deno's
 * standard HTTP file server.
 */
async function handleProduction(
  request: Request,
): Promise<Response | undefined> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return undefined;
  }

  const response = await serveDir(request, {
    fsRoot: vite.outDir,
    showDirListing: false,
    showDotfiles: false,
    showIndex: !vite.isSSR,
    quiet: true,
  });

  if (response.status === 404) {
    await response.body?.cancel();

    return undefined;
  }

  return response;
}

/**
 * Renders an HTML request when SSR is enabled.
 */
async function renderMiddleware(
  request: Request,
): Promise<Response | undefined> {
  if (!vite.isSSR || !isSSRRequest(request)) {
    return undefined;
  }

  return vite.render(request);
}

/**
 * Integrates Vite with Deno's native HTTP server.
 *
 * Returns undefined when the request is not handled,
 * allowing the host application to provide a fallback.
 */
export const plugin: DenoMiddleware = async (
  request,
): Promise<Response | undefined> => {
  await vite.initialize();

  const response = vite.isDev
    ? await handleDevelopment(request)
    : await handleProduction(request);

  if (response !== undefined) {
    return response;
  }

  return renderMiddleware(request);
};

/**
 * Releases Vite development resources.
 */
export async function close(): Promise<void> {
  await vite.close();
}
