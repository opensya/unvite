import type { IncomingMessage, ServerResponse } from "node:http";
import serveStatic from "serve-static";
import type { FastifyReply, FastifyRequest } from "fastify";

import { UniversalHttpAdapter } from "../../http/index.js";
import { isSSRRequest, ViteServer } from "../../vite/index.js";

import type { FastifyPlugin } from "./fastify.types.js";

const adapter = new UniversalHttpAdapter();
const vite = new ViteServer();

interface PluginContext {
  staticMiddleware?: ReturnType<typeof serveStatic>;
}

let contextPromise: Promise<PluginContext> | undefined;

async function closePlugin(): Promise<void> {
  await vite.close();
  contextPromise = undefined;
}

/**
 * Initializes the shared Vite context once and allows retrying after a failed
 * initialization.
 */
async function initialize(): Promise<PluginContext> {
  if (!contextPromise) {
    contextPromise = createContext().catch((error) => {
      contextPromise = undefined;

      throw error;
    });
  }

  return contextPromise;
}

/**
 * Loads the Vite configuration and prepares production static serving.
 */
async function createContext(): Promise<PluginContext> {
  await vite.initialize();

  return {
    staticMiddleware: vite.isDev
      ? undefined
      : serveStatic(vite.outDir, {
          index: vite.isSSR ? false : "index.html",
          redirect: !vite.isSSR,
        }),
  };
}

/**
 * Runs a Node middleware and resolves whether it produced a response.
 *
 * Fastify needs to wait for raw Node middleware before deciding whether to
 * continue its own request lifecycle. The middleware callback means that the
 * request was not handled, while finish means that the raw response was sent.
 */
function runMiddleware(
  middleware: (
    request: IncomingMessage,
    response: ServerResponse,
    next: (error?: unknown) => void,
  ) => void,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      response.off("finish", onFinish);
      response.off("close", onClose);
    };

    const settle = (handled: boolean, error?: unknown) => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();

      if (error) {
        reject(error);
      } else {
        resolve(handled);
      }
    };

    const onFinish = () => settle(true);
    const onClose = () => {
      if (response.writableFinished || response.writableEnded) {
        settle(true);
      }
    };

    response.once("finish", onFinish);
    response.once("close", onClose);

    try {
      middleware(request, response, (error) => settle(false, error));
    } catch (error) {
      settle(false, error);
    }
  });
}

/**
 * Renders an HTML request that was not matched by a Fastify route.
 */
async function renderNotFound(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const { raw } = request;
  const context = await adapter.adapt(raw, reply.raw);
  const webRequest = context.request;
  const response =
    vite.isSSR && isSSRRequest(webRequest)
      ? await vite.render(webRequest)
      : new Response(null, { status: 404 });

  reply.hijack();
  await context.respond(response);
}

/**
 * Integrates Vite with a Fastify application.
 *
 * Register application routes before this plugin. Vite handles development
 * assets and static files in the request hook, while SSR is used only by the
 * not-found fallback for HTML requests.
 */
export const plugin: FastifyPlugin = async (fastify) => {
  const { staticMiddleware } = await initialize();

  // Fastify exposes the underlying Node server before the first request. Using
  // it lets Vite attach HMR to the same server instead of opening another one.
  fastify.addHook("onReady", async () => {
    vite.attachServer(fastify.server);
  });

  fastify.addHook("onRequest", async (request, reply) => {
    const middleware = staticMiddleware
      ? staticMiddleware
      : async (
          rawRequest: IncomingMessage,
          rawResponse: ServerResponse,
          next: (error?: unknown) => void,
        ) => {
          const server = await vite.getServer();

          if (!server) {
            next(new Error("Vite development server is unavailable."));
            return;
          }

          server.middlewares(rawRequest, rawResponse, next);
        };

    const handled = await runMiddleware(middleware, request.raw, reply.raw);

    if (handled) {
      reply.hijack();
      return reply;
    }
  });

  if (vite.isSSR) {
    fastify.setNotFoundHandler(renderNotFound);
  }

  fastify.addHook("onClose", async () => {
    await closePlugin();
  });
};

/**
 * Releases Vite development resources.
 */
export async function close(): Promise<void> {
  await closePlugin();
}
