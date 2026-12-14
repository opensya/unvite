# Releasing Unvite.js

This document is for Unvite.js maintainers. Releases are managed with
[Release It](https://github.com/release-it/release-it),
`@release-it/conventional-changelog`, GitHub Actions, and npm Trusted
Publishing.

## Release flow

The release workflow is `.github/workflows/release.yml`. It has two entry
points that use the same Release It configuration:

### Automatic release after a merged pull request

The workflow listens only to `pull_request` with the `closed` activity type and
the `main` and `dev` branch filters. The release job also checks that the pull
request was merged into one of those branches.

```yaml
github.event.pull_request.merged == true
github.event.pull_request.base.ref == 'main' ||
github.event.pull_request.base.ref == 'dev'
```

Therefore:

- a merged pull request into `main` starts a stable release;
- a merged pull request into `dev` starts a `beta` pre-release;
- a closed but unmerged pull request cannot start a release;
- a direct push to `main` or `dev` cannot start a release;
- a merge into another branch cannot start a release;
- the release commit pushed by Release It cannot start another release.

The workflow checks out the target branch with its complete history and tags.
This is required by the conventional changelog plugin to find the previous
release and calculate the next version.

If the commits since the previous release do not produce a recommended SemVer
increment, Release It exits without publishing. `git.requireCommits` also
prevents an empty release after a release run has already consumed the commits.

Runs use a branch-specific concurrency group with cancellation disabled. A
second merged pull request waits for the first release on that branch to finish
and then checks out the latest branch, preventing concurrent or duplicate
releases.

### Manual release

Open **Actions → Release → Run workflow** and choose a strategy:

- `recommended`: calculate the increment from Conventional Commits;
- `patch`, `minor`, or `major`: force a stable increment;
- `alpha`, `beta`, or `rc`: create a `preminor` release with the selected
  identifier;
- `custom`: provide an exact SemVer such as `1.2.3` or `1.2.3-beta.0`.

The custom version is validated before Release It runs. A pre-release uses a
matching npm dist-tag (`alpha`, `beta`, or `rc`) and is marked as a pre-release
on GitHub. Stable releases use the `latest` npm dist-tag.

## Release It configuration

The configuration is in `.release-it.json`:

- `@release-it/conventional-changelog` recommends the next version and updates
  `CHANGELOG.md` using the Angular Conventional Commits preset;
- the npm plugin updates `package.json` and publishes the package;
- npm versioning uses `--force` because Release It invokes `npm version`, while
  this repository declares pnpm as its required package manager;
- npm publishing also uses `--force` for the same npm 11 `devEngines` check;
- the Git plugin creates the release commit and an annotated `v${version}` tag;
- the GitHub plugin creates the GitHub Release;
- the `before:init` hook runs all quality checks before a version is changed.

The release commit has this format:

```text
chore: release v1.2.3
```

Release It publishes the package only after the checks, build, and package
dry-run have passed.

## Release approval

The release job uses the protected GitHub environment named `release`. The CI
job must pass first, then GitHub pauses the release job until an authorized
reviewer approves it.

Configure the approval rule in **Settings → Environments → release**:

1. Create an environment named `release`.
2. Add the maintainers who are allowed to approve releases as required
   reviewers.
3. Optionally restrict the environment to the `main` and `dev` branches.

Without this environment configuration, GitHub will not request approval
before running the release job.

## Conventional Commits

Use Conventional Commit messages so the recommended version and changelog are
predictable:

```text
fix(express): close Vite when the HTTP server stops
feat(nestjs): support module-level configuration
feat!: change the plugin lifecycle API
docs: improve the Fastify guide
chore: update development dependencies
```

The usual mapping is:

| Commit                     | Version increment          |
| -------------------------- | -------------------------- |
| `fix:`                     | Patch                      |
| `feat:`                    | Minor                      |
| `BREAKING CHANGE:` or `!`  | Major                      |
| `docs:`, `test:`, `chore:` | No increment by themselves |

Keep the commit subject concise and describe the affected integration in the
scope when useful.

## Local commands

Install dependencies and run the normal checks:

```bash
pnpm install
pnpm run fmt:check
pnpm run lint
pnpm run typecheck
pnpm run test -- --run
pnpm run build
```

The following commands do not create a release:

```bash
pnpm run release:dry-run
pnpm run release:version
```

`release:dry-run` performs the configured checks and simulates the recommended
release, npm package, Git commit, tag, and push. `release:version` prints the
recommended next version. Neither command publishes, creates a Git tag, or
changes the current package version.

The `release` script performs a real release and should normally be run by the
GitHub Actions workflow rather than from a developer workstation:

```bash
pnpm run release
```

The real command requires a clean `main` or `dev` branch with an upstream remote. It
creates the release commit and tag, pushes them, publishes `unvitejs`, and
creates the GitHub Release.

## Quality gates

The `release:verify` script runs these checks in order:

```bash
pnpm run fmt:check
pnpm run lint
pnpm run typecheck
pnpm run test -- --run
pnpm run build
pnpm pack --dry-run
```

Formatting is checked without modifying files. The build validates all public
tsdown entry points. `pnpm pack --dry-run` validates the npm package contents
without writing a published package.

If a check fails, Release It stops before changing the version or publishing.

## npm Trusted Publishing

The release workflow does not use a long-lived `NPM_TOKEN`. It uses npm Trusted
Publishing with GitHub Actions OIDC.

Configure a trusted publisher in the npm package settings with:

| npm field            | Value                                                      |
| -------------------- | ---------------------------------------------------------- |
| Provider             | GitHub Actions                                             |
| Organization or user | `opensya`                                                  |
| Repository           | `unvite`                                                   |
| Workflow filename    | `release.yml`                                              |
| Environment          | Optional; use the same environment in GitHub if configured |

The workflow grants only the permissions it needs:

```yaml
permissions:
  contents: write
  id-token: write
```

`id-token: write` is required for OIDC. The workflow deliberately does not set
`NODE_AUTH_TOKEN`. It upgrades npm to a version that supports Trusted
Publishing, and Release It skips npm's legacy authentication check as required
by the Release It OIDC integration.

npm Trusted Publishing also generates provenance for public packages. The
trusted publisher configuration must match the repository and exact workflow
filename. A mismatch can cause npm to reject the publish.

### Package ownership check

Before the first production release, verify the package metadata and your npm
permissions:

```bash
pnpm view unvitejs name version maintainers dist-tags --json
pnpm whoami
```

At the time this integration was prepared, npm reported `unvitejs@0.0.0` and
the `domoutalla` maintainer. Confirm that this is the intended npm account and
that it has publish permission before enabling the first release.

## GitHub permissions and branch protection

Release It needs to push the release commit and tag and to create a GitHub
Release. The repository's branch protection must therefore allow the GitHub
Actions token, or an appropriate release environment/bypass rule, to perform
the release operation on `main` and `dev`.

Do not disable branch protection to fix a release failure. If direct pushes to
`main` are forbidden, choose one of these repository-level solutions:

1. allow the release workflow identity to bypass only the required rule; or
2. change the release design to use a reviewed release pull request before
   enabling automatic publication.

The workflow itself does not use `push` as a trigger, so the release commit
cannot create a release loop.

## Pre-releases and dist-tags

Release It maps pre-release identifiers to npm dist-tags:

```bash
# Equivalent examples used by the workflow
release-it preminor --preRelease=alpha
release-it preminor --preRelease=beta
release-it preminor --preRelease=rc
```

Merging into `dev` produces versions such as `0.27.0-beta.0` and publishes them
under the `beta` dist-tag. The manual `alpha`, `beta`, and `rc` options publish
under their matching dist-tags. Users can install them explicitly:

```bash
pnpm add unvitejs@beta
```

Promoting a candidate to a stable release should be done with a stable manual
choice or a conventional recommended release after the candidate is ready.

## Recovering from a partial failure

Never rerun a failed release blindly. First inspect all four release surfaces:

```bash
pnpm view unvitejs versions --json
git ls-remote --tags origin
gh release list
git status
```

Then identify which operation succeeded:

- **Checks failed:** fix the code and rerun normally. No release should have
  been created.
- **npm succeeded but Git push/tag failed:** confirm the published version and
  complete the Git commit/tag without publishing it again. Use Release It's
  `--no-npm` option for the recovery command.
- **Git tag succeeded but the GitHub Release failed:** rerun the GitHub Release
  step with `--no-increment --no-git --github.release --github.update`.
- **GitHub Release succeeded but npm failed:** do not create another version.
  Confirm the tag and package version, then retry the npm operation for the
  same version using `--no-increment` and without recreating the GitHub Release.

For every recovery, verify that the version in `package.json`, the `v*` Git
tag, `CHANGELOG.md`, the npm version, and the GitHub Release all match before
declaring the incident resolved.

## References

- [Release It documentation](https://github.com/release-it/release-it)
- [Conventional Changelog plugin](https://github.com/release-it/conventional-changelog)
- [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)
- [GitHub pull request events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)
