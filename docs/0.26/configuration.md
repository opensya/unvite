---
title: Configuration
description: Configure Vite, SSR, and build output in Unvite.js.
navigation:
  title: Configuration
  icon: i-lucide-settings-2
---

# Configuration

Unvite.js accepts the regular Vite configuration plus a small `ssr` extension.
Use `defineConfig` from `unvitejs` in `vite.config.ts`:

```ts
import { defineConfig } from "unvitejs";

export default defineConfig({
  root: ".",
  server: {
    hmr: true,
  },
});
```

Most Vite options can be used unchanged. The integration passes requests to
Vite and leaves application-specific routing to your HTTP server.

## Enable SSR

Set `ssr` to `true` for the default SSR setup:

```ts
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: true,
});
```

The server entry must export a `render` function:

```ts
export function render({ request, template }: { request: Request; template: string }) {
  return new Response(template, {
    headers: { "content-type": "text/html" },
  });
}
```

## SSR options

Use the `options` property to customize the SSR entry, template, and output
directories:

```ts
import { defineConfig } from "unvitejs";

export default defineConfig({
  ssr: {
    options: {
      entry: "/src/entry-server.ts",
      template: "index.html",
      serverEntry: "dist/server/entry-server.js",
      clientOutDir: "dist/client",
      serverOutDir: "dist/server",
    },
  },
});
```

`entry` is used during development. `serverEntry` is used to load the built
server module in production. `template` is relative to the project root, and
the output directories are relative to that root.

## Inline integration options

Framework integrations accept the same configuration shape when options need
to be declared near the server setup. For example, NestJS supports:

```ts
UnviteModule.forRoot({
  ssr: true,
});
```

Prefer `vite.config.ts` for shared Vite settings and inline options for
integration-specific setup.
