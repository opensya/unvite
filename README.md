# Unvite

Universal Vite integration for HTTP servers.

Unvite allows you to integrate Vite into your existing HTTP server without changing your backend architecture or adopting a specific frontend framework.

## Features

- Vite development middleware.
- Hot Module Replacement (HMR).
- Server-Side Rendering (SSR).
- Client and server builds.
- Production static file serving.
- TypeScript support.
- ESM and CommonJS support.

## Installation

```bash
pnpm add unvite vite
```

## Getting started

### Express

```bash
pnpm add express
```

```typescript
import express from "express";
import { plugin } from "unvite/plugins/express";

const app = express();

app.use(plugin);

app.listen(3000);
```

Unvite automatically handles the Vite development server in development and serves the compiled application in production.

## Configuration

Configure your application through `vite.config.ts`.

```typescript
import { defineConfig } from "unvite";

export default defineConfig({
  ssr: true,
});
```

## Build

```typescript
import { ViteServer } from "unvite";

const vite = new ViteServer();

await vite.build();
```

You can also build the client and server separately.

```typescript
await vite.build({ target: "client" });
await vite.build({ target: "server" });
```

## Contributing

Contributions, suggestions and bug reports are welcome.

## License

[MIT](./LICENSE)

---

An open-source project by [Opensya](https://opensya.com).