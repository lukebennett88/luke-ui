# Dependencies

## Where versions live

Put versions in the `catalog:` block of `pnpm-workspace.yaml` and write `catalog:` in package
manifests, so Renovate moves a shared dependency once.

Two dependencies have coupled versions:

- `vite-plus` pins `vite` (as an alias for `@voidzero-dev/vite-plus-core`), `vitest`, and
  `@vitest/*` at exact versions, and `overrides` forces one copy of `vite` and `vitest` across the
  workspace. The catalog entries for those packages must equal vite-plus's pins. Renovate updates
  only `vite-plus`, and the `Sync vite-plus pins` workflow then runs `pnpm sync:vite-plus` on
  Renovate's branch to copy the pins into the catalog and regenerate the lockfile. Run the same
  command after changing `vite-plus` by hand. The workflow pushes with a GitHub App that can write
  repository contents, configured as the `TOOLCHAIN_SYNC_APP_CLIENT_ID` variable and the
  `TOOLCHAIN_SYNC_APP_PRIVATE_KEY` secret.
- `playwright` is pinned to the exact version in the
  [visual test image](VISUAL_TESTING.md#baseline). Renovate groups the npm package and Docker image
  updates in one pull request.

## The release quarantine

pnpm (`minimumReleaseAge: 4320`) and Renovate (`.github/renovate.json5`) both quarantine releases
for three days. Renovate's quarantine covers the dependency it updates. pnpm's covers everything the
update pulls in, so a bump to a three-day-old release can still fail on a transitive package
published yesterday. `trustLockfile: true` skips the check for entries already in the lockfile, so
it fails only when a lockfile is generated, never on `pnpm install --frozen-lockfile`.

## The exclude lists

Renovate edits only catalog entries in `pnpm-workspace.yaml`. Maintain `minimumReleaseAgeExclude`,
`trustPolicyExclude`, `peerDependencyRules`, `overrides`, and `allowBuilds` by hand. An update can
make an entry unnecessary or wrong, and only a maintainer reading the failure will notice.

When a pull request fails to install because a version is too young or fails `trustPolicy`, add the
exact version to the matching exclude list. An exact-version entry grants nothing once that version
is older than the quarantine. To prune one, delete it, run `pnpm install`, and keep the deletion if
the install succeeds.

## Runtime dependencies

Every consumer installs the `dependencies` of `@luke-ui/react`. Declare a package there only when
the published JavaScript or declarations import it. Keep build-time packages in `devDependencies`.
The [packed-consumer harness](TESTING.md#package-consumption) fails on an undeclared import or an
unused dependency. The package audit's decisions are in
[#719](https://github.com/lukebennett88/luke-ui/issues/719).

Declare a dependency rather than bundling it, unless there is a concrete reason, such as needing a
small part of a package whose install would cost consumers far more. To bundle one, list it in
`devDependencies` and in `deps.onlyBundle` in `packages/@luke-ui/react/vite.config.ts`. The build
fails on a bundled package that `deps.onlyBundle` does not list. Commit the `inlinedDependencies`
metadata the packer writes to `package.json`. Paper and Tactile bundle `@capsizecss/metrics` the
same way, in `packages/@luke-ui/theme-build/theme-package.ts`.

## Changesets

Before `@luke-ui/react` 1.0.0, no pull request needs a changeset, including one that moves a runtime
or peer dependency. [#721](https://github.com/lukebennett88/luke-ui/issues/721) owns release
mechanics, the theme packages' final peer ranges, and dependency compatibility.

`@luke-ui/rainbow-sprinkles` is a publishable 0.x runtime support package outside the stable Luke UI
1.x consumer API. Publish it with React whenever React depends on a Rainbow version that is not on
the registry.

## Renovate

Monthly `lockFileMaintenance` is the only update that moves transitive versions.

Only the `type definitions` group automerges. Merge every other Renovate pull request by hand.
Visual regression reports screenshot differences without failing, and some pull requests need an
exclude list entry before they install. A merge to `main` moves the visual baseline, and the
[visual review sweep](VISUAL_TESTING.md#review-check) then dispatches a new comparison for open pull
requests, at most five per sweep, with the 30-minute schedule starting the rest. An unchanged pull
request passes `visual-review` without a rebase, unless its branch conflicts with `main`. The sweep
skips fork pull requests and branches whose comparison workflow files differ from `main`'s, which
fail with `Baseline is out of date` until a push. `main` currently has no branch protection, so
nothing yet requires branches to be up to date. With that rule on, a behind pull request cannot
merge until it is updated, and the update's new head starts its own comparison, so the sweep matters
most for pull requests that need no update.

## Tooling versions

- **pnpm:** The root `packageManager` field pins the exact version without a hash, which avoids
  Renovate's Corepack-based hash regeneration. Install pnpm yourself to bootstrap.
- **Node:** The root `devEngines.runtime` caret range is the minimum compatible Node version, not a
  pin of the newest patch. pnpm installs the runtime and links it as `node_modules/.bin/node`, so
  `pnpm exec node` and pnpm scripts use it. Bare `node` may not.
- **Node majors:** Renovate groups Node majors with `@types/node` majors as `node`, but they can
  arrive at different times. The Renovate Node configuration check fails CI until their majors
  agree, so complete a split group by hand. Also update the Cloudflare Pages `NODE_VERSION` setting,
  because Pages ignores `devEngines.runtime`.
