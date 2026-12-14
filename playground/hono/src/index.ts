import { Hono } from "hono";
import { plugin } from "../../../src/plugins/hono/index.js";

const app = new Hono();

app.get("/api/health", (context) => {
  return context.json({
    status: "ok",
  });
});

app.use("*", plugin);

export default app;
