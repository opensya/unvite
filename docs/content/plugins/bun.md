---
title: Bun
description: Integrate Vite with Bun through Unvite.js's Web plugin.
navigation:
  icon: i-simple-icons-bun
---

Bun serves Hono and other Web Standard applications through a `fetch` handler.
Use Unvite.js's Web plugin to integrate Vite with Bun.

## Installation

```bash
bun add unvitejs vite
```

## Register the plugin

```typescript
import { close, plugin } from "unvitejs/plugins/web";

const handler = async (request: Request): Promise<Response> => {
  return (
    (await plugin(request)) ??
    new Response("Not Found", {
      status: 404,
    })
  );
};

const server = Bun.serve({
  port: 3000,
  fetch: handler,
});

console.log(`http://${server.hostname}:${server.port}`);
```

The Web plugin returns `undefined` when Vite does not handle a request. Use
that result to provide your application's fallback response or route handler.

## Development and production

In development, the plugin forwards requests to Vite's middleware and supports
HMR. In production, it serves generated static assets. Build with:

```bash
unvitejs build
```

Enable SSR in `vite.config.ts` when the application has a server entry:

```typescript
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

## Graceful shutdown

Bun owns the HTTP server lifecycle, so stop it and close Vite from the same
shutdown handler:

```typescript
process.once("SIGINT", async () => {
  server.stop();
  await close();
});

process.once("SIGTERM", async () => {
  server.stop();
  await close();
});
```

Calling `close()` releases Vite's development server and file-system watchers.
