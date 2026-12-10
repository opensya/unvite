import { ViteServer } from "../../vite/vite.server.js";
import { UniversalHttpAdapter } from "../../http/index.js";
import { isSSRRequest } from "../../vite/vite.utils.js";

import { createStaticMiddleware } from "./web.static.js";

import type { WebMiddleware } from "./web.types.js";

const adapter = new UniversalHttpAdapter();
const vite = new ViteServer();

interface PluginContext {
  staticMiddleware?: WebMiddleware;
}

let contextPromise: Promise<PluginContext> | undefined;

/**
 * Initializes the plugin once.
 * Allows retrying if initialization fails.
 */
function initialize(): Promise<PluginContext> {
  if (!contextPromise) {
    contextPromise = createContext().catch((error) => {
      contextPromise = undefined;

      throw error;
    });
  }

  return contextPromise;
}

/**
 * Loads Vite configuration and prepares static serving.
 */
async function createContext(): Promise<PluginContext> {
  await vite.initialize();

  const staticMiddleware = vite.isDev
    ? undefined
    : createStaticMiddleware({
        root: vite.outDir,
        index: vite.isSSR ? false : "index.html",
      });

  return {
    staticMiddleware,
  };
}

/**
 * Converts a Web request into Node.js HTTP objects
 * compatible with Vite's middleware.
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
 * Renders requests eligible for server-side rendering.
 */
const renderMiddleware: WebMiddleware = async (
  request,
): Promise<Response | undefined> => {
  if (!vite.isSSR || !isSSRRequest(request)) {
    return undefined;
  }

  return vite.render(request);
};

/**
 * Integrates Vite with HTTP servers using Web Standard APIs.
 *
 * Returns undefined when the request is not handled.
 */
export const plugin: WebMiddleware = async (
  request,
): Promise<Response | undefined> => {
  const { staticMiddleware } = await initialize();

  const response = staticMiddleware
    ? await staticMiddleware(request)
    : await handleDevelopment(request);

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
