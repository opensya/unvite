import type { NestMiddleware } from "@nestjs/common";

import { close as closeNodePlugin, plugin as nodePlugin } from "../node/node.plugin.js";

import type { NodeMiddleware } from "../node/node.types.js";

/** Middleware function for advanced NestJS registrations. */
export const plugin: NodeMiddleware = nodePlugin;

/** Nest-compatible middleware class for advanced registrations. */
export class UnviteMiddleware implements NestMiddleware {
  use: NestMiddleware["use"] = plugin;
}

/** Releases resources owned by the default Node integration. */
export const close: typeof closeNodePlugin = closeNodePlugin;
