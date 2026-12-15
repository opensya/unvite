---
title: Hono
description: Integrate Vite into Hono with Unvite.js Web Standard middleware.
navigation:
  icon: i-simple-icons-hono
---

Unvite.js integrates with Hono through a middleware compatible with Hono's Web
Standard request and response APIs.

Hono applications are request handlers rather than HTTP server instances. The
runtime that starts the server owns the shutdown lifecycle, so Unvite.js exposes a
`close()` function that must be called when that runtime stops.

## Installation

Install Unvite.js, Vite, and Hono:

```bash
pnpm add unvitejs vite hono
```

## Register the plugin

Register application routes before the Unvite.js middleware:

```typescript
import { Hono } from "hono";
import { plugin } from "unvitejs/plugins/hono";

const app = new Hono();

app.get("/api/health", (context) => context.json({ status: "ok" }));

app.use("*", plugin);

export default app;
```

Hono handles application routes first. Requests not handled by Hono are passed
to Vite for development assets, static files, or SSR.

## Development

Use the normal development command for your runtime. The plugin forwards the
original Web `Request` to Vite, so Vite transforms and HMR work without a
second HTTP server.

For Bun, a complete entry point looks like this:

```typescript
import { Hono } from "hono";
import { close, plugin } from "unvitejs/plugins/hono";

const app = new Hono();

app.use("*", plugin);

const server = Bun.serve({
  port: 3000,
  fetch: app.fetch,
});

process.on("SIGTERM", async () => {
  server.stop();
  await close();
});
```

## SSR

Enable SSR in `vite.config.ts`:

```typescript
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

When SSR is enabled, eligible HTML requests are rendered by the configured
server entry. API requests and other requests that do not match the SSR
criteria continue through Hono's middleware chain.

## Production

Build the application with the Unvite.js CLI:

```bash
unvitejs build
```

In production, the plugin serves generated static assets. With SSR enabled, it
renders HTML through the server entry.

## Graceful shutdown

Because Hono does not own the underlying server, call `close()` from the
runtime's shutdown handler after stopping the HTTP server:

```typescript
import { close } from "unvitejs/plugins/hono";

await close();
```

This releases Vite's development server and file-system watchers. The same
pattern applies to Bun, Node.js, Deno, and other runtimes that can serve a Hono
handler.
