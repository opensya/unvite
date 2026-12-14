import { afterEach, describe, expect, it, vi } from "vitest";

import { attachServer, close } from "../src/plugins/express/index.js";
import { ViteServer } from "../src/vite/vite.server.js";
import { createServer } from "node:http";

afterEach(async () => {
  await close();
});

describe("Express plugin", () => {
  // Express owns the HTTP server lifecycle, so the plugin exposes an explicit close API.
  it("closes Vite when the application shuts down", async () => {
    const closeSpy = vi.spyOn(ViteServer.prototype, "close");

    await close();

    expect(closeSpy).toHaveBeenCalledTimes(1);
    closeSpy.mockRestore();
  });

  // The underlying Node server close event must trigger the same cleanup automatically.
  it("closes Vite when the attached HTTP server closes", async () => {
    const server = createServer();
    const closeSpy = vi.spyOn(ViteServer.prototype, "close");

    attachServer(server);
    server.emit("close");
    await new Promise<void>((resolve) => setImmediate(resolve));

    expect(closeSpy).toHaveBeenCalledTimes(1);
    closeSpy.mockRestore();
  });
});
