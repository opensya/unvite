import { plugin as webPlugin } from "../web/web.plugin.js";

import type { MiddlewareHandler } from "hono";

/**
 * Integrates Vite into a Hono application.
 *
 * Hono routes run before this middleware when it is registered after them.
 * Requests not handled by Vite are delegated to the next Hono middleware.
 */
export const plugin: MiddlewareHandler = async (context, next) => {
  const response = await webPlugin(context.req.raw);

  if (response !== undefined) {
    return response;
  }

  await next();
};

/**
 * Releases the Vite resources shared by the Web and Hono integrations.
 */
export { close } from "../web/web.plugin.js";
