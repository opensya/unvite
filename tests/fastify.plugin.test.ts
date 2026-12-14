import Fastify from "fastify";

import { afterEach, describe, expect, it, vi } from "vitest";

import { close, plugin } from "../src/plugins/fastify/index.js";
import { ViteServer } from "../src/vite/vite.server.js";

const applications: ReturnType<typeof Fastify>[] = [];

afterEach(async () => {
  await Promise.all(applications.splice(0).map((application) => application.close()));
  await close();
});

describe("Fastify plugin", () => {
  // Routes registered by the application must be handled before Unvite.js's Vite
  // middleware is given a chance to process the request.
  it("preserves Fastify application routes", async () => {
    const application = Fastify();
    applications.push(application);

    application.get("/api/health", async () => ({
      status: "ok",
    }));

    await application.register(plugin);

    const response = await application.inject({
      method: "GET",
      url: "/api/health",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  // Closing the Fastify application must also release Vite's development server.
  it("closes Vite when Fastify shuts down", async () => {
    const application = Fastify();
    applications.push(application);
    const closeSpy = vi.spyOn(ViteServer.prototype, "close");

    await application.register(plugin);
    await application.close();

    expect(closeSpy).toHaveBeenCalledTimes(1);
    closeSpy.mockRestore();
  });
});
