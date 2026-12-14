# Contributing to Unvite

Thank you for your interest in contributing to Unvite. Unvite is a universal
Vite integration layer for HTTP servers and runtimes.

The project is published on npm as `unvitejs`. The repository and project name
remain **Unvite**.

## Before you start

- Check the existing [issues](https://github.com/opensya/unvite/issues) and
  pull requests before starting a change.
- For a significant feature or a new server integration, open an issue first
  so the design can be discussed.
- Keep changes focused. Avoid mixing unrelated refactors with a feature or a
  bug fix.

## Development setup

Requirements:

- Node.js compatible with the versions supported by the project.
- pnpm `12.28.0`.

Clone the repository and install dependencies:

```bash
git clone https://github.com/opensya/unvite.git
cd unvite
pnpm install
```

Create a branch from `main`:

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/my-change
```

## Project structure

```text
src/
├── cli/                # Unvite command-line interface
├── http/               # HTTP abstractions and Node/Web adapters
├── plugins/            # Server and runtime integrations
└── vite/               # Vite server, configuration, and build logic
tests/                  # Vitest test suites
docs/                   # User and integration documentation
playground/             # Small applications for manual verification
```

Each public plugin should have its own directory under `src/plugins`. Export
its public API from an `index.ts` file and add the corresponding entry to
`tsdown.config.ts` and `package.json` when introducing a new plugin.

Use the existing integrations as references:

- Node-compatible servers use the Node adapter.
- Web Standard runtimes use the Web adapter.
- Framework integrations should preserve the framework's routing and lifecycle
  conventions.
- A plugin must close Vite cleanly when its server shuts down.

## Available scripts

Run the checks before opening a pull request:

```bash
pnpm test -- --run       # Run the test suite once
pnpm run typecheck       # Check TypeScript types
pnpm run build           # Build every public entry point
pnpm run fmt:check       # Check formatting
pnpm run lint            # Check lint rules
```

Format the project and apply automatic lint fixes when appropriate:

```bash
pnpm run fmt
pnpm run lint:fix
```

When changing a plugin, also run its playground when one exists. Playgrounds
are useful for verifying middleware ordering, HMR, SSR, and graceful shutdown
with the real server runtime.

## Tests

Tests use [Vitest](https://vitest.dev/). Every behavior change should include
or update tests that explain what is being verified.

Prefer tests that cover observable behavior, such as:

- requests handled by the application before Vite;
- requests forwarded to Vite when the application does not handle them;
- development and production behavior;
- SSR configuration when relevant;
- Vite cleanup when the HTTP server stops;
- errors and fallback behavior.

Add comments only when they clarify the behavior under test. A test name and a
small focused setup should normally explain the rest.

## Documentation

Update the relevant Markdown documentation when changing a public API, a
plugin, the CLI, configuration, or the development workflow.

Installation and import examples must use `unvitejs`:

```ts
import { plugin } from "unvitejs/plugins/node";
```

The CLI binary is still named `unvite`:

```bash
unvite build
```

Documentation is written in English and uses front matter where appropriate so
it can be rendered by a Nuxt UI/Nuxt Content documentation site.

## Commits

Use a short, imperative commit subject. Conventional Commit prefixes are
recommended:

```text
feat(express): add graceful shutdown support
fix(node): handle missing request URLs
docs: improve the NestJS integration guide
test(fastify): cover Vite cleanup on close
```

Keep each commit focused and avoid committing generated output such as
`dist/`, coverage reports, or local environment files.

## Pull requests

Before opening a pull request:

1. Rebase or merge the latest `main` into your branch.
2. Run the complete validation commands listed above.
3. Update tests and documentation for the change.
4. Explain the behavior changed and how it was verified.
5. Include a link to the related issue when one exists.

Pull requests should be small enough to review and should leave the existing
integrations working. A maintainer may ask for changes to the API, lifecycle
handling, tests, or documentation before merging.

## Reporting bugs and requesting features

Use the [issue tracker](https://github.com/opensya/unvite/issues). Include:

- the runtime and framework versions;
- the Node.js, Bun, or Deno version;
- the Unvite version;
- a minimal reproduction or repository when possible;
- the expected and actual behavior;
- relevant logs or error messages.

Security issues should not be disclosed in a public issue. Contact the project
maintainers privately through the repository's security reporting channel.

## License

By contributing to Unvite, you agree that your contributions will be licensed
under the [MIT License](./LICENSE).
