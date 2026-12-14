# AGENTS.md

## Role

You are helping maintain an application that uses **Unvite.js** to integrate
Vite with an existing HTTP server. The npm package is named `unvitejs`, while
the CLI command is `unvitejs`.

Your job is to adapt Unvite.js to this application's architecture. Do not treat
Unvite.js as a replacement for the application's server, router, framework, or
runtime.

## Before changing the application

Inspect the project before proposing or applying changes:

1. Identify the runtime: Node.js, Bun, Deno, or another compatible runtime.
2. Identify the HTTP server or framework: Express, Fastify, Hono, NestJS, or
   another server.
3. Read the application's entry point, routes, middleware registration, build
   scripts, and Vite configuration.
4. Check whether the application uses client rendering, SSR, or both.
5. Check how the application starts and stops its HTTP server.
6. Read the matching Unvite.js integration guide in `docs/plugins/` or the online
   project documentation.

Prefer the smallest integration that fits the existing application. Preserve
the project's package manager, module system, directory layout, naming, and
existing scripts.

## Installation and imports

Install Unvite.js from npm as `unvitejs`:

```bash
pnpm add unvitejs vite
```

Add the host framework package when it is not already installed. Use the
matching public export:

```ts
import { plugin } from "unvitejs/plugins/express";
import { plugin } from "unvitejs/plugins/fastify";
import { plugin } from "unvitejs/plugins/hono";
import { UnviteModule } from "unvitejs/plugins/nestjs";
import { plugin } from "unvitejs/plugins/node";
import { plugin } from "unvitejs/plugins/web";
```

Do not import from Unvite.js's `src/` directory or from an internal build path.
The CLI is invoked as:

```bash
unvitejs build
```

## Integration principles

- Keep application routes and API endpoints owned by the application server.
- Register Unvite.js after application routes when the framework uses ordered
  middleware.
- Let requests that are not handled by the application reach Vite.
- Use the Node integration for Node HTTP request/response objects.
- Use the Web integration for standard `Request` and `Response` handlers.
- Use the dedicated framework integration when one exists.
- Avoid starting a second HTTP server when Unvite.js can attach to the existing
  server.
- Keep development-only behavior out of production code paths.

For a browser test, remember that entering a URL sends a `GET` request. Use an
HTTP client or the application's normal client to test `POST`, `PUT`, or
`DELETE` routes.

## Framework guidance

### Express

Register application routes before `plugin`, then call `attachServer(server)`
with the server returned by `app.listen()`. Close the HTTP server normally so
Unvite.js can close Vite through the server lifecycle.

### Fastify

Register application routes before the Unvite.js plugin. The plugin integrates
with Fastify's lifecycle, so `await app.close()` must be used during shutdown.

### Hono

Register application routes before the Unvite.js middleware. The runtime owns the
server lifecycle, so stop the runtime and call `close()` from
`unvitejs/plugins/hono` in the shutdown handler.

### NestJS

Prefer the NestJS-native module API:

```ts
import { Module } from "@nestjs/common";
import { UnviteModule } from "unvitejs/plugins/nestjs";

@Module({
  imports: [UnviteModule.forRoot()],
})
export class AppModule {}
```

Use `UnviteModule.forRoot()` once in the root module. Preserve NestJS
controllers, guards, pipes, and middleware. Do not manually recreate the
Unvite.js middleware unless a custom NestJS middleware chain is required.

### Bun and Deno

Bun and Deno use the Web integration:

```ts
import { plugin } from "unvitejs/plugins/web";
```

Use the runtime's native `fetch` handler and call the exported `close()` when
the runtime shuts down.

## Vite and SSR

Keep Vite settings in `vite.config.ts` unless the integration specifically
requires inline options:

```ts
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

When SSR is enabled:

- API routes should continue to be handled by the backend;
- eligible HTML requests may be rendered by the SSR entry;
- the server entry must export a `render` function;
- client and server output directories must match the deployment setup.

Do not enable SSR merely to serve a client-only application. First inspect the
existing frontend entry points and deployment model.

## Shutdown behavior

Every integration must close Vite when the application stops. When modifying
startup or shutdown code:

1. Stop accepting new HTTP requests.
2. Wait for the host server's shutdown operation when the runtime supports it.
3. Close Vite using the integration lifecycle or its explicit `close()` API.
4. Avoid registering duplicate signal handlers or closing Vite multiple times.

Never leave Vite watchers running after the application exits.

## Safe AI workflow

For an integration task:

1. Inspect the application before editing.
2. Explain which Unvite.js integration and middleware position are appropriate.
3. Modify the existing entry point and scripts instead of creating a parallel
   server unless the project explicitly needs one.
4. Verify the application's API routes and frontend routes separately.
5. Test development mode, production build, and shutdown when relevant.
6. Update the project's own documentation with the final setup.

Do not modify Unvite.js's source code, publish packages, change the application's
framework, or replace its build system unless the developer explicitly asks
for that work.

## Verification

Use the commands already defined by the application. Typical checks are:

```bash
pnpm dev
pnpm test
pnpm run build
pnpm start
```

Do not assume these scripts exist: inspect `package.json` first. At minimum,
verify one backend route, one frontend route, the Vite development server, the
production build, and graceful shutdown when those features are part of the
application.

## Communication rules

When reporting work, state:

- which runtime and framework were detected;
- which Unvite.js integration was selected and why;
- which files were changed;
- which commands were run and their results;
- any assumptions or remaining manual checks.
