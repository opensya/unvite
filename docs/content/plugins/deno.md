---
title: Deno
description: Integrate Vite with Deno through Unvite.js's Web plugin.
navigation:
  icon: i-simple-icons-deno
---

Deno applications use Unvite.js's Web plugin with the native `Deno.serve` API.
The Web plugin supports development middleware, production static files, and
SSR.

## Installation

Add Unvite.js and Vite to the Deno project. With a `package.json`, use:

```bash
deno add npm:unvitejs npm:vite
```

The Web plugin uses the standard Web `Request` and `Response` APIs, which are
available natively in Deno.

## Register the plugin

```typescript
import { close, plugin } from "unvitejs/plugins/web";

const controller = new AbortController();

const server = Deno.serve(
  {
    port: 3000,
    signal: controller.signal,
  },
  async (request) =>
    (await plugin(request)) ??
    new Response("Not Found", {
      status: 404,
    }),
);

console.log("http://localhost:3000");
```

The plugin returns `undefined` when the request is not handled, allowing the
application to provide its own fallback response.

## Development and production

Run the application with Deno:

```bash
deno run --allow-net --allow-read --allow-env src/main.ts
```

In development, Unvite.js forwards requests to Vite and enables HMR. In
production, it serves the generated static assets. Build with:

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

Stop accepting requests, wait for Deno's server to finish, then close Vite:

```typescript
async function shutdown() {
  server.shutdown();
  await server.finished;
  await close();
}

Deno.addSignalListener("SIGINT", () => void shutdown());
Deno.addSignalListener("SIGTERM", () => void shutdown());
```

Calling `close()` releases Vite's development server and file-system watchers.
