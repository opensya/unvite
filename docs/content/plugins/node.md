---
title: Node.js
description: Integrate Vite into a native Node.js HTTP server with Unvite.js.
navigation:
  icon: i-simple-icons-nodedotjs
---

Unvite.js integrates with native Node.js HTTP servers through the Node middleware.
It supports Vite development middleware, HMR, production static files, and SSR.

## Installation

```bash
pnpm add unvitejs vite
```

## Register the middleware

Pass each request to `plugin` and provide a fallback for requests that Unvite.js
does not handle:

```typescript
import { createServer } from "node:http";
import { attachServer, close, plugin } from "unvitejs/plugins/node";

const server = createServer((request, response) => {
  void plugin(request, response, (error) => {
    response.statusCode = error ? 500 : 404;
    response.end(error ? "Internal Server Error" : "Not Found");
  });
});

attachServer(server);
server.listen(3000, "127.0.0.1");
```

`attachServer()` connects Vite HMR to the Node.js HTTP server instead of
starting a second server. Call it before the first request is handled.

## Development

Run the application with `NODE_ENV=development` or without a production
environment:

```bash
pnpm exec tsx src/index.ts
```

Unvite.js runs Vite in middleware mode and forwards unhandled requests to Vite for
transforms, assets, and HMR.

## SSR

Enable SSR in `vite.config.ts`:

```typescript
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

Eligible HTML requests are rendered through the configured server entry. Other
requests continue to the fallback callback.

## Production

Build the application with the Unvite.js CLI:

```bash
unvitejs build
```

The middleware serves the generated static assets. With SSR enabled, HTML
requests are rendered through the server entry.

## Graceful shutdown

Close the Node.js HTTP server first, then close Vite:

```typescript
async function shutdown() {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

  await close();
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());
```

Calling `close()` releases Vite's development server and file-system watchers.
