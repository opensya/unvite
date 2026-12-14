---
title: CLI
description: Build client and SSR bundles with the Unvite command line interface.
navigation:
  title: CLI
  icon: i-lucide-terminal
---

# CLI

The package is installed as `unvitejs`, but its command line binary is named
`unvite`.

## Build

Build the client application, and the SSR server when SSR is enabled:

```bash
unvite build
```

Add it to `package.json`:

```json
{
  "scripts": {
    "build": "unvite build",
    "build:client": "unvite build --only-client",
    "build:server": "unvite build --only-server"
  }
}
```

## Build targets

```bash
unvite build --only-client
unvite build --only-server
```

`--only-client` builds only the browser bundle. `--only-server` builds only
the SSR bundle. Do not use both flags together.

## Options

| Option          | Alias | Description                                   |
| --------------- | ----- | --------------------------------------------- |
| `--only-client` | —     | Build only the client bundle.                 |
| `--only-server` | —     | Build only the SSR server bundle.             |
| `--root`        | —     | Set the project root directory.               |
| `--config`      | `-c`  | Use a specific Vite configuration file.       |
| `--mode`        | `-m`  | Set the build mode. Defaults to `production`. |

Examples:

```bash
unvite build --root apps/web
unvite build --config config/vite.config.ts
unvite build --mode staging
```
