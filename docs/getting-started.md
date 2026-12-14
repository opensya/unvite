---
title: Getting started
description: Install Unvite.js and connect Vite to your HTTP server.
navigation:
  title: Getting started
  icon: i-lucide-rocket
---

# Getting started

## Installation

Install `unvitejs` and Vite in the application that owns your HTTP server:

```bash
pnpm add unvitejs vite
```

Add the adapter package required by your server when it is not already part of
the application:

```bash
pnpm add express       # Express
pnpm add fastify       # Fastify
pnpm add hono          # Hono
pnpm add @nestjs/common @nestjs/core @nestjs/platform-express # NestJS
```

The integration packages are exported from `unvitejs` as subpaths. This keeps
framework-specific dependencies out of integrations that you do not use.

## Development flow

1. Create or keep your existing HTTP server.
2. Register the Unvite.js integration after your application routes when the
   framework uses ordered middleware.
3. Start the server in development mode.
4. Open the application in a browser. Vite handles frontend assets and HMR;
   your backend continues to handle its own routes.

For example, the Express integration is a regular middleware:

```ts
import express from "express";
import { attachServer, plugin } from "unvitejs/plugins/express";

const app = express();

app.get("/api/hello", (_request, response) => {
  response.json({ hello: "you" });
});

app.use(plugin);

const server = app.listen(3000);
attachServer(server);
```

Use an HTTP client or `curl` to test a `POST` endpoint. Typing a URL in a
browser sends a `GET` request, so it cannot directly test a `POST` route.

## Vite configuration

Create `vite.config.ts` in the application root when you need to customize
Vite or enable SSR:

```ts
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

Without SSR, Unvite.js serves the client application and static assets. With SSR
enabled, it also loads the server entry configured by Unvite.js.

## Production flow

Build the application with the Unvite.js CLI:

```bash
unvitejs build
```

Start your HTTP server with `NODE_ENV=production`. The selected integration
serves the generated assets and uses the SSR entry when SSR is enabled.

## Graceful shutdown

The server integration should close Vite when the HTTP server stops. Fastify
and NestJS connect this automatically to their lifecycle. For Express and
Node.js, call `attachServer(server)` and close the HTTP server normally. Hono,
Bun, and Deno expose a `close()` function for the runtime shutdown handler.
