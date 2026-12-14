import Fastify from "fastify";

import { plugin } from "../../src/plugins/fastify/index.js";

const app = Fastify({ logger: true });

app.get("/api/health", async () => ({
  status: "ok",
}));

await app.register(plugin);

await app.listen({
  host: "127.0.0.1",
  port: 3000,
});

console.log("http://localhost:3000");
