import { createServer, type Server } from "node:http";

import { afterEach, describe, expect, it } from "vitest";

import { UniversalHttpAdapter } from "../src/http/http.adapter.js";

const servers: Server[] = [];

// Close every temporary server so tests do not leave open handles behind.
afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) => {
        if (!server.listening) {
          return Promise.resolve();
        }

        return new Promise<void>((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        });
      },
    ),
  );
});

async function listen(server: Server): Promise<number> {
  servers.push(server);

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("The test server did not expose a TCP address.");
  }

  return address.port;
}

describe("UniversalHttpAdapter", () => {
  // Verify the complete Node-to-Web-to-Node path, including request body,
  // response status, headers, and response body conversion.
  it("runs a Web handler on a Node HTTP server", async () => {
    const adapter = new UniversalHttpAdapter();
    const handler = adapter.wrap(async (request) => {
      expect(request.method).toBe("POST");
      expect(await request.text()).toBe("hello");

      return new Response("world", {
        status: 201,
        headers: { "content-type": "text/plain" },
      });
    });

    const server = createServer((request, response) => {
      void handler(request, response);
    });

    const port = await listen(server);
    const response = await fetch(`http://127.0.0.1:${port}/echo`, {
      method: "POST",
      body: "hello",
    });

    expect(response.status).toBe(201);
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(await response.text()).toBe("world");
  });

  // A thrown handler error should be converted into the adapter's documented
  // generic 500 response instead of leaving the Node response unresolved.
  it("turns handler errors into an internal server error", async () => {
    const adapter = new UniversalHttpAdapter();
    const handler = adapter.wrap(() => {
      throw new Error("failure");
    });
    const server = createServer((request, response) => {
      void handler(request, response);
    });

    const port = await listen(server);
    const response = await fetch(`http://127.0.0.1:${port}/failure`);

    expect(response.status).toBe(500);
    expect(await response.text()).toBe("Internal Server Error");
  });
});
