import type { Awaitable } from "../../http/http.types.js";

export type WebMiddleware = (
  request: Request,
) => Awaitable<Response | undefined>;

export interface StaticOptions {
  root: string;
  index?: string | false;
}
