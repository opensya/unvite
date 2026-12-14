# Unvite

[![CI](https://github.com/opensya/unvite/actions/workflows/ci.yml/badge.svg)](https://github.com/opensya/unvite/actions/workflows/ci.yml)

Universal Vite integration for HTTP servers.

The project is named Unvite and is published on npm as `unvitejs` because the
`unvite` package name is already reserved.

Unvite integrates Vite into your existing HTTP server without changing your backend architecture or requiring a specific frontend framework.

Bring your own server, choose your frontend framework, and let Unvite handle Vite integration.

## Features

- Vite development middleware.
- Hot Module Replacement (HMR).
- Server-Side Rendering (SSR).
- Universal HTTP adapters.
- Client and server builds.
- Production static file serving.
- Built-in command-line interface.
- TypeScript support.
- ESM and CommonJS support.

## Installation

```bash
pnpm add unvitejs vite
```

## Getting started

Unvite provides two universal HTTP integrations: one for Node.js HTTP servers and another for servers using the Web Standard Request and Response APIs.

### Express

```bash
pnpm add express
```

```typescript
import express from "express";
import { plugin } from "unvitejs/plugins/express";

const app = express();

app.use(plugin);

app.listen(3000);
```

### Node.js

```typescript
import { createServer } from "node:http";
import { plugin } from "unvitejs/plugins/node";

const server = createServer((req, res) => {
  void plugin(req, res, (error) => {
    res.statusCode = error ? 500 : 404;
    res.end(error ? "Internal Server Error" : "Not Found");
  });
});

server.listen(3000);
```

### NestJS

NestJS applications using the Express adapter can register the middleware class
with `MiddlewareConsumer`:

```bash
pnpm add @nestjs/common
```

```typescript
import { Module } from "@nestjs/common";
import { UnviteModule } from "unvitejs/plugins/nestjs";

@Module({
  imports: [UnviteModule.forRoot()],
})
export class AppModule {}
```

Use `UnviteMiddleware` directly with `MiddlewareConsumer` only when you need a
custom middleware chain.

### Web Standard

For HTTP servers using the standard `Request` and `Response` interfaces.

```typescript
import { plugin } from "unvitejs/plugins/web";

export async function fetch(request: Request): Promise<Response> {
  return (
    (await plugin(request)) ??
    new Response("Not Found", {
      status: 404,
    })
  );
}
```

This integration is designed for runtimes and frameworks such as Bun and Deno. For Hono,
you can use the dedicated integration:

```ts
import { Hono } from "hono";
import { plugin } from "unvitejs/plugins/hono";

const app = new Hono();

app.get("/api/health", (context) => context.json({ status: "ok" }));
app.use("*", plugin);
```

Register the plugin after application routes so those routes are evaluated first.

## Configuration

Configure your application through `vite.config.ts`.

```typescript
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

Unvite supports both client-side applications and server-side rendering.

You can also customize your SSR configuration:

```typescript
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: {
    options: {
      entry: "/src/entry-server.ts",
      template: "index.html",
      clientOutDir: "dist/client",
      serverOutDir: "dist/server",
      serverEntry: "dist/server/entry-server.js",
    },
  },
});
```

## CLI

Unvite provides a built-in CLI to build your application.

```bash
unvite build
```

Build the client or SSR server separately:

```bash
unvite build --only-client
unvite build --only-server
```

### Build options

| Option           | Description                      |
| ---------------- | -------------------------------- |
| `--only-client`  | Build only the client bundle     |
| `--only-server`  | Build only the SSR server bundle |
| `--root`         | Specify the project root         |
| `--config`, `-c` | Specify a configuration file     |
| `--mode`, `-m`   | Specify the build mode           |
| `--help`, `-h`   | Display help                     |

Add Unvite to your `package.json` scripts:

```json
{
  "scripts": {
    "build": "unvite build",
    "build:client": "unvite build --only-client",
    "build:server": "unvite build --only-server"
  }
}
```

## Programmatic API

You can also build your application programmatically without using the CLI.

```typescript
import { ViteServer } from "unvitejs";

const vite = new ViteServer();

await vite.build();
```

Build individual targets:

```typescript
await vite.build({ target: "client" });
await vite.build({ target: "server" });
```

## Development and production

Unvite adapts its behavior to the application environment.

- **Development:** integrates Vite middleware into your HTTP server.
- **Production:** serves compiled client assets and renders SSR requests when enabled.

Set `NODE_ENV=production` when running your application in production.

## Contributing

Contributions, suggestions, and bug reports are welcome.

Feel free to open an issue or submit a pull request on [GitHub](https://github.com/opensya/unvite).

## License

[MIT](./LICENSE)

---

An open-source project by [Opensya](https://opensya.com).
