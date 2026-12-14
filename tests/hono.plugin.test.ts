import { Hono } from "hono";
import { afterEach, describe, expect, it } from "vitest";

import { close, plugin } from "../src/plugins/hono/index.js";

afterEach(async () => {
  await close();
});

describe("Hono plugin", () => {
  // Hono runtimes own the server lifecycle, so the integration exposes an explicit close API.
  it("exposes a shutdown function", () => {
    expect(close).toBeTypeOf("function");
  });

  // Hono routes registered before Unvite.js must keep handling application requests.
  it("preserves Hono application routes", async () => {
    const application = new Hono();

    application.get("/api/health", (context) => context.json({ status: "ok" }));
    application.use("*", plugin);

    const response = await application.request("http://localhost/api/health");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  // A request not handled by Vite must continue through the Hono middleware chain.
  it("delegates unhandled requests to the next middleware", async () => {
    const application = new Hono();

    application.use("*", plugin);
    application.get("/api/fallback", (context) => context.json({ source: "hono" }));

    const response = await application.request("http://localhost/api/fallback");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ source: "hono" });
  });
});
