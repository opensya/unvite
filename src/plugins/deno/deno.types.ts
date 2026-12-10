import type { Awaitable } from "../../http/http.types.js";

export type DenoMiddleware = (
  request: Request,
) => Awaitable<Response | undefined>;
