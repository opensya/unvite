import type { Request, Response, NextFunction } from "express";

import type {
  Awaitable,
  HttpHandler,
  UniversalHttpAdapter,
  NodeHttpAdapterOptions,
} from "../../http/index.js";

export interface ExpressContext {
  readonly request: Request;
  readonly response: Response;
  readonly next: NextFunction;
}

export type ExpressHttpHandler = (
  request: globalThis.Request,
  context: ExpressContext,
) => Awaitable<globalThis.Response>;

export interface ExpressPluginOptions extends NodeHttpAdapterOptions {
  /**
   * Allows callers to provide an existing adapter instance.
   */
  adapter?: UniversalHttpAdapter;
}

export type ExpressPluginHandler = HttpHandler | ExpressHttpHandler;
