# NestJS

Unvite integrates with NestJS applications through a middleware compatible with
Nest's `MiddlewareConsumer`. The current integration targets NestJS applications
using the default Express adapter.

## Installation

Install Unvite, Vite, and NestJS:

```bash
pnpm add unvite vite @nestjs/common @nestjs/core @nestjs/platform-express
```

## Register the middleware

Apply `UnviteMiddleware` to the routes that should be able to reach the Vite
application:

```typescript
import { MiddlewareConsumer, Module } from "@nestjs/common";
import { UnviteMiddleware } from "unvite/plugins/nestjs";

@Module({})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(UnviteMiddleware).forRoutes("*");
  }
}
```

The middleware can be registered globally with `"*"`, or restricted to a
specific route pattern:

```typescript
consumer.apply(UnviteMiddleware).forRoutes("{*path}");
```

Unvite delegates to the next NestJS middleware when Vite does not handle the
request. API controllers and other NestJS routes therefore continue to work.

## Development

Start the NestJS application normally. Unvite loads the Vite configuration and
serves Vite's development middleware, including HMR:

```bash
pnpm exec tsx src/main.ts
```

Configure Vite in `vite.config.ts` as usual. For SSR, enable the SSR option in
the Unvite configuration:

```typescript
import { defineConfig } from "unvite";

export default defineConfig({
  ssr: true,
});
```

## Production

Build the client, and the server when using SSR, with the Unvite CLI:

```bash
unvite build
```

In production, the middleware serves the generated static assets. When SSR is
enabled, HTML requests are rendered by the configured server entry instead of
falling back to `index.html`.

## Closing Vite

NestJS applications that manage their shutdown lifecycle explicitly can close
Unvite's Vite server alongside the Nest application:

```typescript
import { close } from "unvite/plugins/nestjs";

await app.close();
await close();
```

This is especially useful during development, where Vite may keep file-system
watchers and other development resources open.

## Function form

If a middleware class is not needed, the plugin function can be registered
directly:

```typescript
import { MiddlewareConsumer, Module } from "@nestjs/common";
import { plugin } from "unvite/plugins/nestjs";

@Module({})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(plugin).forRoutes("*");
  }
}
```
