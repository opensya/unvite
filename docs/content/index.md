---
title: Unvite
description: Integrate Vite into any HTTP server without changing your backend architecture.
navigation: false
---

::div{class="py-16 relative rounded-3xl overflow-hidden pb-0"}
  ::div{class="absolute inset-0 bg-linear-to-br from-purple-500 dark:to-neutral-950"}
  <AppGrain aria-hidden="true" class="absolute inset-0 opacity-50" />
  ::

  ::u-container{class="relative"}
    ::div{class="flex flex-col"}

      <h1 class="font-notch text-9xl mb-0">Unvite</h1>

      ::div
        Integrate Vite into your existing Node.js, Bun, or Deno server without
        replacing your framework, router, or application architecture.
      ::
    ::
  ::
::

Unvite connects [Vite](https://vite.dev/) to an existing HTTP server. It gives you Vite development features, HMR, production assets, and optional SSR while letting your backend keep its own routing and lifecycle.

::u-page-grid
---

class: gap-3 mt-16
---

::u-page-card
---

title: Get started
description: Install Unvite.js and connect Vite to your existing HTTP server.
icon: i-lucide-rocket
to: /getting-started
spotlight: true
class: shadow-lg
ui:
leading: h-38 flex items-start
---

::

::u-page-card
---

title: Choose an integration
description: Find the right plugin for Node.js, Express, Fastify, Hono, or NestJS.
icon: i-lucide-network
to: /plugins/express
spotlight: true
class: shadow-lg
ui:
leading: h-38 flex items-start
---

::

::u-page-card
---

title: Configuration
description: Configure Vite, SSR, and build output for your application.
icon: i-lucide-settings-2
to: /configuration
spotlight: true
class: shadow-lg
ui:
leading: h-38 flex items-start
---

::

::

## Integrations

::u-page-grid
---

class: gap-3
---

::u-page-card{title="Express" description="Attach Vite to an Express application with standard middleware." icon="i-simple-icons-express" to="/plugins/express"}
::

::u-page-card{title="Fastify" description="Integrate Vite with Fastify's lifecycle and graceful shutdown." icon="i-simple-icons-fastify" to="/plugins/fastify"}
::

::u-page-card{title="Hono" description="Use Vite with Hono's Web Standard request and response APIs." icon="i-simple-icons-hono" to="/plugins/hono"}
::

::u-page-card{title="NestJS" description="Use the native UnviteModule.forRoot() integration in NestJS." icon="i-simple-icons-nestjs" to="/plugins/nestjs"}
::

::u-page-card{title="Node.js" description="Connect Vite to a native Node.js HTTP server." icon="i-simple-icons-nodedotjs" to="/plugins/node"}
::

::u-page-card{title="Bun" description="Use the Web plugin with Bun's native fetch server." icon="i-simple-icons-bun" to="/plugins/bun"}
::

::u-page-card{title="Deno" description="Use the Web plugin with Deno.serve and native fetch APIs." icon="i-simple-icons-deno" to="/plugins/deno"}
::

::

## What Unvite.js provides

- Vite development middleware and HMR for an existing HTTP server;
- production client assets and optional SSR builds;
- framework integrations that preserve application routes and middleware;
- a consistent setup for Node.js, Bun, and Deno environments;
- lifecycle helpers that close Vite when the host server shuts down;
- a CLI for building client and server bundles.

::callout
---

icon: i-lucide-info
color: neutral
variant: subtle
---

Unvite.js does not replace your HTTP server, router, framework, or runtime. It
connects Vite to the server you already use and lets that server keep ownership
of application routes and its lifecycle.
::
