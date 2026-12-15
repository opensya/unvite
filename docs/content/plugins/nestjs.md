---
title: NestJS
description: Integrate Vite into NestJS with the native UnviteModule API.
navigation:
  icon: i-simple-icons-nestjs
---

Unvite.js integrates with NestJS applications through a middleware compatible with
Nest's `MiddlewareConsumer`. The current integration targets NestJS applications
using the default Express adapter.

## Installation

Install Unvite.js, Vite, and NestJS:

```bash
pnpm add unvitejs vite @nestjs/common @nestjs/core @nestjs/platform-express
```

## Register the module

Import `UnviteModule` once in your root application module:

```typescript
import { Module } from "@nestjs/common";
import { UnviteModule } from "unvitejs/plugins/nestjs";

@Module({
  imports: [UnviteModule.forRoot()],
})
export class AppModule {}
```

`forRoot()` automatically registers the middleware globally, connects Vite to
NestJS's HTTP server for HMR, and closes Vite with the NestJS application.

Pass Vite options directly when needed:

```typescript
@Module({
  imports: [
    UnviteModule.forRoot({
      ssr: true,
    }),
  ],
})
export class AppModule {}
```

Unvite.js delegates to the next NestJS middleware when Vite does not handle the
request. API controllers and other NestJS routes therefore continue to work.

## Development

Start the NestJS application normally. Unvite.js loads the Vite configuration and
serves Vite's development middleware, including HMR:

```bash
pnpm exec tsx src/main.ts
```

Configure Vite in `vite.config.ts` as usual. For SSR, enable the SSR option in
the Unvite.js configuration:

```typescript
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

## Production

Build the client, and the server when using SSR, with the Unvite.js CLI:

```bash
unvitejs build
```

In production, the middleware serves the generated static assets. When SSR is
enabled, HTML requests are rendered by the configured server entry instead of
falling back to `index.html`.

## Advanced middleware usage

For a custom NestJS middleware chain, use `UnviteMiddleware` or `plugin`
directly. The automatic module lifecycle management is not used in this mode.

```typescript
import { MiddlewareConsumer, Module } from "@nestjs/common";
import { UnviteMiddleware } from "unvitejs/plugins/nestjs";

@Module({})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(UnviteMiddleware).forRoutes("*");
  }
}
```

When using the advanced form, call `close()` during application shutdown if
your application creates a custom lifecycle.
