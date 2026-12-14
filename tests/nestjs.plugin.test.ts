import { afterEach, describe, expect, it } from "vitest";

import { close, plugin, UnviteMiddleware } from "../src/plugins/nestjs/index.js";

afterEach(async () => {
  await close();
});

describe("NestJS plugin", () => {
  // Nest users can register the function directly with MiddlewareConsumer.
  it("exposes a Node-compatible middleware function", () => {
    expect(typeof plugin).toBe("function");
  });

  // The class form keeps the standard Nest middleware registration pattern available.
  it("provides a Nest-compatible middleware class", () => {
    const middleware = new UnviteMiddleware();

    expect(middleware.use).toBe(plugin);
  });
});
