import type { NestMiddleware } from "@nestjs/common";

import { close as closeNodePlugin, plugin as nodePlugin } from "../node/node.plugin.js";

import type { NodeMiddleware } from "../node/node.types.js";

/**
 * Middleware function for Nest applications using the Express adapter.
 *
 * Register it after application routes so Vite only handles requests that
 * were not handled by Nest.
 */
export const plugin: NodeMiddleware = nodePlugin;

/**
 * Nest-compatible middleware class for use with MiddlewareConsumer.
 */
export class UnviteMiddleware implements NestMiddleware {
  use: NestMiddleware["use"] = plugin;
}

/**
 * Releases the Vite resources shared with the Node integration.
 */
export const close: typeof closeNodePlugin = closeNodePlugin;
