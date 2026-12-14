import type { Server } from "node:http";
import serveStatic from "serve-static";

import { ViteServer } from "../../vite/vite.server.js";
import { UniversalHttpAdapter } from "../../http/index.js";
import { isSSRRequest } from "../../vite/vite.utils.js";

import type { InlineConfig } from "../../vite/vite.types.js";
import type { NodeMiddleware, NodePlugin } from "./node.types.js";

/**
 * Creates an isolated Vite-powered Node middleware.
 *
 * Each integration can own its Vite lifecycle and configuration. This is
 * important for framework integrations such as NestJS, where the application
 * controls startup and shutdown.
 */
export function createNodePlugin(config: InlineConfig = {}): NodePlugin {
  const adapter = new UniversalHttpAdapter();
  const vite = new ViteServer(config);

  interface PluginContext {
    staticMiddleware?: NodeMiddleware;
  }

  let contextPromise: Promise<PluginContext> | undefined;

  function initialize(): Promise<PluginContext> {
    if (!contextPromise) {
      contextPromise = createContext().catch((error) => {
        contextPromise = undefined;
        throw error;
      });
    }

    return contextPromise;
  }

  async function createContext(): Promise<PluginContext> {
    await vite.initialize();

    const staticMiddleware = vite.isDev
      ? undefined
      : serveStatic(vite.outDir, {
          index: vite.isSSR ? false : "index.html",
          redirect: !vite.isSSR,
        });

    return { staticMiddleware };
  }

  const renderMiddleware: NodeMiddleware = async (req, res, next): Promise<void> => {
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

  const middleware: NodeMiddleware = async (req, res, next): Promise<void> => {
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

  return {
    middleware,
    attachServer(server: Server): void {
      vite.attachServer(server);
    },
    close(): Promise<void> {
      return vite.close();
    },
  };
}

const defaultPlugin = createNodePlugin();

/** Integrates Vite with a native Node.js HTTP server. */
export const plugin: NodeMiddleware = defaultPlugin.middleware;

/** Attaches the default plugin to a native HTTP server for HMR. */
export function attachServer(server: Server): void {
  defaultPlugin.attachServer(server);
}

/** Releases resources owned by the default Node integration. */
export function close(): Promise<void> {
  return defaultPlugin.close();
}
