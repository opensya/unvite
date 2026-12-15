---
title: Fastify
description: Integrate Vite into Fastify with lifecycle-aware Unvite.js middleware.
navigation:
  icon: i-simple-icons-fastify
---

Unvite.js integrates with Fastify through a Fastify plugin. It uses Fastify's
request lifecycle, preserves Fastify routes, and automatically closes Vite when
the Fastify application shuts down.

## Installation

Install Unvite.js, Vite, and Fastify:

```bash
pnpm add unvitejs vite fastify
```

## Register the plugin

Register your Fastify routes first, then register the Unvite.js plugin:

```typescript
import Fastify from "fastify";
import { plugin } from "unvitejs/plugins/fastify";

const app = Fastify({ logger: true });

app.get("/api/health", async () => ({
  status: "ok",
}));

await app.register(plugin);

await app.listen({
  host: "127.0.0.1",
  port: 3000,
});
```

Registering application routes before Unvite.js allows Fastify handlers to respond
normally. Requests that are not handled by Fastify are then passed to Vite.

## Development

Start the Fastify application with `NODE_ENV=development` or without a
production environment:

```bash
pnpm exec tsx src/index.ts
```

Unvite.js starts Vite in middleware mode and attaches it to Fastify's underlying
Node.js server. This enables Vite transforms and HMR without starting a second
HTTP server.

## SSR

Enable SSR in `vite.config.ts`:

```typescript
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

When SSR is enabled, unmatched HTML requests are rendered by the configured
server entry. API requests and non-HTML requests continue through Fastify's
normal not-found behavior.

## Production

Build the application with the Unvite.js CLI:

```bash
unvitejs build
```

In production, the plugin serves the generated static assets. With SSR enabled,
it renders HTML through the server entry instead of serving `index.html`
directly.

## Graceful shutdown

The plugin registers a Fastify `onClose` hook. Calling `app.close()` therefore
closes Vite automatically:

```typescript
await app.close();
```

No additional shutdown handler is required. This releases Vite's development
server and file-system watchers cleanly.

For advanced integrations that do not use the Fastify plugin lifecycle, Unvite.js
also exposes an explicit `close()` function:

```typescript
import { close } from "unvitejs/plugins/fastify";

await close();
```
