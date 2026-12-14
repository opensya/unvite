---
title: Unvite
description: Integrate Vite into any HTTP server without changing your backend architecture.
navigation:
  title: Introduction
  icon: i-lucide-house
---

# Unvite

Unvite connects [Vite](https://vite.dev/) to an existing HTTP server. It gives
you Vite development features, HMR, production assets, and optional SSR while
letting your backend keep its own routing and lifecycle.

Unvite is the project name. The package is published as **`unvitejs`** because
the `unvite` package name is already reserved on npm.

## What Unvite does

- Adds Vite middleware to an existing HTTP server.
- Preserves routes handled by your backend framework.
- Supports development mode with HMR.
- Supports client builds and optional SSR builds.
- Provides integrations for Node.js, Express, Fastify, Hono, NestJS, Bun, and
  Deno.
- Exposes a small API that follows the conventions of each server.

## Choose an integration

| Server or runtime | Integration                | Documentation               |
| ----------------- | -------------------------- | --------------------------- |
| Express           | `unvitejs/plugins/express` | [Express](/plugins/express) |
| Fastify           | `unvitejs/plugins/fastify` | [Fastify](/plugins/fastify) |
| Hono              | `unvitejs/plugins/hono`    | [Hono](/plugins/hono)       |
| NestJS            | `unvitejs/plugins/nestjs`  | [NestJS](/plugins/nestjs)   |
| Node.js HTTP      | `unvitejs/plugins/node`    | [Node.js](/plugins/node)    |
| Bun               | `unvitejs/plugins/web`     | [Bun](/plugins/bun)         |
| Deno              | `unvitejs/plugins/web`     | [Deno](/plugins/deno)       |

## Quick example

Install the package and Vite:

```bash
pnpm add unvitejs vite
```

Then register the integration that matches your server. For example, an
Express application can use the Unvite middleware as a normal Express
middleware:

```ts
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

Application routes are registered before Unvite. Requests that are not handled
by the backend are then passed to Vite.

## Next steps

- [Get started](/getting-started)
- [Configure Unvite](/configuration)
- [Use the CLI](/cli)
- [Choose a server integration](/plugins/express)

## Community

Unvite is open source and developed by [Opensya](https://opensya.com/). Report
bugs and suggest improvements on [GitHub](https://github.com/opensya/unvite).
