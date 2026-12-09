import type { Server } from "node:http";
import serveStatic from "serve-static";

import { ViteServer } from "../../vite/vite.server.js";
import { UniversalHttpAdapter } from "../../http/index.js";
import { isSSRRequest } from "../../vite/vite.utils.js";

import type { NodeMiddleware } from "./node.types.js";

const adapter = new UniversalHttpAdapter();
const vite = new ViteServer();

interface PluginContext {
  staticMiddleware?: NodeMiddleware;
}

let contextPromise: Promise<PluginContext> | undefined;

/**
 * Attaches the native HTTP server to Vite for HMR.
 * Must be called before the first request.
 */
export function attachServer(server: Server): void {
  vite.attachServer(server);
}

/**
 * Initializes the plugin once and allows retrying
 * if initialization fails.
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
 * Loads the Vite configuration and prepares
 * production static file serving.
 */
async function createContext(): Promise<PluginContext> {
  await vite.initialize();

  const staticMiddleware = vite.isDev
    ? undefined
    : serveStatic(vite.outDir, {
        index: vite.isSSR ? false : "index.html",
        redirect: !vite.isSSR,
      });

  return {
    staticMiddleware,
  };
}

/**
 * Renders requests that were not handled by Vite
 * or the static file middleware.
 */
const renderMiddleware: NodeMiddleware = async (
  req,
  res,
  next,
): Promise<void> => {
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

/**
 * Integrates Vite with a native Node.js HTTP server.
 */
export const plugin: NodeMiddleware = async (req, res, next): Promise<void> => {
  try {
    const { staticMiddleware } = await initialize();

    const onUnhandled = (error?: unknown): void => {
      if (error) {
        next(error);
        return;
      }

      void renderMiddleware(req, res, next);
    };

    if (staticMiddleware) {
      await staticMiddleware(req, res, onUnhandled);
      return;
    }

    const server = await vite.getServer();

    if (!server) {
      throw new Error("Vite development server is unavailable.");
    }

    server.middlewares(req, res, onUnhandled);
  } catch (error) {
    next(error);
  }
};

/**
 * Releases Vite development resources.
 */
export async function close(): Promise<void> {
  await vite.close();
}
