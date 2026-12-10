import { Hono } from "hono";
import { plugin } from "../../../src/plugins/web/web.plugin.js";

const app = new Hono();

app.get("/api/health", (context) => {
  return context.json({
    status: "ok",
  });
});

app.use("*", async (context, next) => {
  const response = await plugin(context.req.raw);

  if (response !== undefined) {
    return response;
  }

  await next();
});

export default app;
