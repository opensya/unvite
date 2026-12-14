import type { NestMiddleware } from "@nestjs/common";

import { UnviteService } from "./nestjs.service.js";

/** Connects NestJS requests to the Vite instance owned by UnviteService. */
export class UnviteModuleMiddleware implements NestMiddleware {
  constructor(private readonly service: UnviteService) {}

  use: NestMiddleware["use"] = (request, response, next) =>
    this.service.middleware(request, response, next);
}
