---
title: Express
description: Integrate Vite into an Express application with Unvite.js middleware.
navigation:
  icon: i-simple-icons-express
---

Unvite.js integrates with Express through a standard Express middleware. It
supports Vite development middleware, HMR, production static files, and SSR.

## Installation

Install Unvite.js, Vite, and Express:

```bash
pnpm add unvitejs vite express
```

## Register the middleware

Register application routes before the Unvite.js middleware so Express handlers
can respond first:

```typescript
import express from "express";
import { attachServer, plugin } from "unvitejs/plugins/express";

const app = express();

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use(plugin);

const server = app.listen(3000, () => {
  console.log("http://localhost:3000");
});

attachServer(server);
```

`attachServer()` lets Vite use Express's underlying Node.js server for HMR
instead of opening a second server. It also connects Vite to the server's
`close` event for automatic cleanup.

## Development

Start the Express application normally:

```bash
pnpm exec tsx src/index.ts
```

In development, Unvite.js runs Vite in middleware mode. Requests not handled by
Express are forwarded to Vite for transforms, assets, and HMR.

## SSR

Enable SSR in `vite.config.ts`:

```typescript
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

When SSR is enabled, eligible HTML requests are rendered by the configured
server entry. API and non-HTML requests continue through Express's middleware
chain.

## Production

Build the application with the Unvite.js CLI:

```bash
unvitejs build
```

In production, the middleware serves generated static assets. With SSR enabled,
HTML requests are rendered through the server entry.

## Graceful shutdown

Express does not provide a universal application shutdown hook. Close the HTTP
server from your application's signal handler:

```typescript
async function shutdown() {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());
```

Because `attachServer(server)` listens for the server's `close` event, Vite is
closed automatically after `server.close()` completes. The plugin resets its
internal context so a later server instance can start cleanly.

For advanced integrations that do not call `attachServer()`, use the explicit
`close()` export after stopping the HTTP server:

```typescript
import { close } from "unvitejs/plugins/express";

await close();
```
