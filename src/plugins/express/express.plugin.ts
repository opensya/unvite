import type { Server } from "node:http";
import express, { type RequestHandler } from "express";

import { ViteServer } from "../../vite/vite.server.js";
import { UniversalHttpAdapter } from "../../http/index.js";
import { isSSRRequest } from "../../vite/vite.utils.js";

const adapter = new UniversalHttpAdapter();
const vite = new ViteServer();

interface PluginContext {
  staticMiddleware?: RequestHandler;
}

let contextPromise: Promise<PluginContext> | undefined;

/** Closes Vite and resets the shared context for a future server instance. */
export async function close(): Promise<void> {
  await vite.close();
  contextPromise = undefined;
}

export function attachServer(server: Server): void {
  vite.attachServer(server);

  // Express exposes the underlying Node server, so its close event can own
  // Vite's shutdown without requiring application-level cleanup code.
  server.once("close", () => {
    void close();
  });
}

/**
 * Initializes the plugin context once and allows retrying after a failure.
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
 * Loads the Vite configuration and prepares static serving.
 */
async function createContext(): Promise<PluginContext> {
  await vite.initialize();

  const staticMiddleware = vite.isDev
    ? undefined
    : express.static(vite.outDir, {
        index: vite.isSSR ? false : "index.html",
        redirect: !vite.isSSR,
      });

  return {
    staticMiddleware,
  };
}

/**
 * Renders SSR when the request was not handled by Vite or the static
 * middleware. Only GET and HEAD requests that explicitly accept HTML are
 * considered by isSSRRequest().
 */
const renderMiddleware: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    if (!vite.isSSR) {
      next();
      return;
    }

    const { request, respond } = await adapter.adapt(req, res);

    if (!isSSRRequest(request)) {
      next();
      return;
    }

    const response = await vite.render(request);

    await respond(response);
  } catch (error) {
    next(error);
  }
};

export const plugin: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const { staticMiddleware } = await initialize();

    // Both the static middleware and Vite use next() to indicate that they did
    // not produce a response. In that case, continue with the SSR fallback.
    const onUnhandled = (error?: unknown): void => {
      if (error) {
        next(error);
        return;
      }

      void renderMiddleware(req, res, next);
    };

    if (staticMiddleware) {
      staticMiddleware(req, res, onUnhandled);
      return;
    }

    const server = await vite.getServer();

    if (!server) {
      throw new Error("Vite development server is unavailable.");
    }

    const context = await adapter.adaptNode(req, res, onUnhandled);

    server.middlewares(context.req, context.res, context.next);
  } catch (error) {
    next(error);
  }
};
