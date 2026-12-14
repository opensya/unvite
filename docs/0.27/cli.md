---
title: CLI
description: Build client and SSR bundles with the Unvite.js command line interface.
navigation:
  title: CLI
  icon: i-lucide-terminal
---

# CLI

The package is installed as `unvitejs`, and its command line binary is named
`unvitejs`.

## Build

Build the client application, and the SSR server when SSR is enabled:

```bash
unvitejs build
```

Add it to `package.json`:

```json
{
  "scripts": {
    "build": "unvitejs build",
    "build:client": "unvitejs build --only-client",
    "build:server": "unvitejs build --only-server"
  }
}
```

## Build targets

```bash
unvitejs build --only-client
unvitejs build --only-server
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
unvitejs build --root apps/web
unvitejs build --config config/vite.config.ts
unvitejs build --mode staging
```
