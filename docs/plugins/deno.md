# Deno

Deno applications use Unvite's Web plugin with the native `Deno.serve` API.
The Web plugin supports development middleware, production static files, and
SSR.

## Installation

Add Unvite and Vite to the Deno project. With a `package.json`, use:

```bash
deno add npm:unvite npm:vite
```

The Deno plugin also uses the standard library HTTP file server for production
assets.

## Register the plugin

```typescript
import { close, plugin } from "unvite/plugins/web";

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

In development, Unvite forwards requests to Vite and enables HMR. In
production, it serves the generated static assets. Build with:

```bash
unvite build
```

Enable SSR in `vite.config.ts` when the application has a server entry:

```typescript
import { defineConfig } from "unvite";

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
