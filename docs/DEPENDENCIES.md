# Dependencies

## Where versions live

Put versions in the `catalog:` block of `pnpm-workspace.yaml` and write `catalog:` in package
manifests, so Renovate moves a shared dependency once.

The `peers` catalog holds the React range that `@luke-ui/react` publishes, separate from the version
the workspace develops against. Its lower bound is the oldest React the package supports, and the
packed-consumer tests install that version with its matching types. Renovate leaves this catalog
alone. Raise it by hand, and only when the package needs a newer React.

Three dependencies have coupled versions:

- `vite-plus` pins `vite` (as an alias for `@voidzero-dev/vite-plus-core`), `vitest`, and
  `@vitest/*` at exact versions, and `overrides` forces one copy of `vite` and `vitest` across the
  workspace. The catalog entries for those packages must equal vite-plus's pins. Renovate updates
  only `vite-plus`, and the `Sync Renovate branches` workflow then runs `pnpm sync:vite-plus` on
  Renovate's branch to copy the pins into the catalog and regenerate the lockfile. Run the same
  command after changing `vite-plus` by hand. The workflow pushes with a GitHub App that can write
  repository contents, configured as the `TOOLCHAIN_SYNC_APP_CLIENT_ID` variable and the
  `TOOLCHAIN_SYNC_APP_PRIVATE_KEY` secret.
- `playwright` is pinned to the exact version in the
  [visual test image](VISUAL_TESTING.md#baseline). Renovate groups the npm package and Docker image
  updates in one pull request.
- `@shikijs/types` has one copy across the workspace, forced by `overrides`. `fumadocs-core` adds
  fields to its types, and the docs app sees them only when Shiki and every Fumadocs package share
  that copy. Renovate moves its catalog entry with `shiki`.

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
metadata the packer writes to `package.json`. Renovate cannot build, so the `Sync Renovate branches`
workflow runs `pnpm sync:bundled` to copy those versions from the lockfile. It runs only on the
branches it lists, so when `check` fails on any other Renovate branch because `inlinedDependencies`
is stale, such as a Capsize major, run the command there and push. When you bundle another package,
add its Renovate branch to that list. Paper and Tactile bundle `@capsizecss/metrics` the same way,
in `packages/@luke-ui/theme-build/theme-package.ts`.

## Changesets

Before `@luke-ui/react` 1.0.0, no pull request needs a changeset, including one that moves a runtime
or peer dependency. [#721](https://github.com/lukebennett88/luke-ui/issues/721) owns the 1.0.0
release.

### Choosing a release type

From 1.0.0, add a changeset for every change that affects a published package, and describe any
visual change in it. Choose the release type by the effect on consumers. A change to private code
can still be breaking.

- **Major:** Remove or rename a public token, prop, or theme option, or break documented behaviour.
  Breaking an existing custom theme is also major, such as by requiring a new token or rejecting an
  input that used to compile. That holds when the published themes are updated in the same release,
  and when the stricter validation is for accessibility.
- **Minor:** Add a compatible token, prop, or theme option, or deliberately change the look of a
  whole theme or several component families. A new token is compatible when every existing theme
  input compiles unchanged and generates it.
- **Patch:** Fix a defect or make a narrow visual refinement. Exact generated colours are not
  guaranteed, so a small change to them is a patch. A patch of `@luke-ui/react` must work with theme
  stylesheets compiled by any earlier patch of the same minor, so its components cannot start
  reading a theme custom property that those stylesheets lack.

For a 0.x package, use minor for anything major or minor above, and patch for the rest.

### Releasing the themes with `@luke-ui/react`

Each theme's `workspace:~` peer range on `@luke-ui/react` starts at the version the theme was
compiled with and accepts only later patches of the same minor. Releasing a theme after an
`@luke-ui/react` patch therefore raises the oldest patch the theme supports.

Changesets releases the themes by itself only when `@luke-ui/react` leaves that range, and only as a
patch. Add the themes to the changeset yourself in two cases:

- **`@luke-ui/react` has a minor or major release.** Mark every 0.x theme minor, because the new
  theme version drops support for the `@luke-ui/react` version before it. As a patch, it would reach
  applications whose range is `^0.1.0` and conflict with the `@luke-ui/react` they have installed.
- **An `@luke-ui/react` patch changes the CSS that `defineTheme` generates for them.** Mark the
  affected themes patch, or npm keeps serving the old CSS. To find them, build the packages before
  and after the change and compare each theme's `dist/stylesheet.css`.

### Releasing

CI builds the packages and stages them on npm. Nobody can install them until a maintainer approves
them there with 2FA.

1. Merge a changeset to `main`. The `Release` workflow opens a "Version Packages" pull request.
2. On that pull request, click **Approve workflows to run**. Merge it when the checks pass.
3. When the `Release` run finishes, open the **Staged Packages** tab in your npm account settings.
   Approve `@luke-ui/react` first, then the themes, which depend on it.
4. Create a GitHub release for each package at the commit that was staged, with a tag such as
   `@luke-ui/react@1.0.0`.

If a `Release` run fails, look in the **Staged Packages** tab:

- If every new version is staged or published, ignore the failure. A push to `main` while versions
  wait for approval stages them again, and npm answers `409 Conflict`.
- If a version is missing, fix the cause and reject the versions still waiting, because they would
  fail with the same `409`. Then click **Re-run all jobs** on the run that merging "Version
  Packages" started. It stages the same commit and skips published versions.

### Releasing a snapshot

A snapshot puts the packages on `main` on npm under the `snapshot` dist-tag, so you can test them
before a release. It leaves `latest` and the repository alone.

1. On the **Actions** tab, run the `Release` workflow on `main`.
2. In the **Staged Packages** tab, check that each new version contains `-snapshot-` and has the
   `snapshot` tag. Approve all of them, `@luke-ui/react` first.
3. On each package's npm page, check that the new version's provenance names `release.yml` and the
   commit the run used. The `snapshot` tag should point to that version, and `latest` should not
   have moved.
4. Run the `Test` workflow with `react-spec` and `tactile-spec` set to the exact versions you
   approved, because the `snapshot` tag can move. Install any other theme with the matching
   `@luke-ui/react` by hand.

If the run fails after staging some packages, reject those and start a new run. Re-running the
failed job stages the same versions again and gets a `409`.

## Renovate

Monthly `lockFileMaintenance` is the only update that moves transitive versions.

Renovate rebases any of its branches that fall behind `main` (`rebaseWhen: 'behind-base-branch'`),
including outside the weekly `schedule`, because `updateNotScheduled` defaults to true. Every merge
to `main` moves the [visual baseline](VISUAL_TESTING.md#baseline), and a rebase gives the branch a
new head SHA, so CI and the visual comparison rerun against the current `main`. Renovate leaves a
branch alone once anyone else has committed to it, other than the `Sync Renovate branches` workflow.
Rebase that branch by hand, or tick the rebase box in its pull request.

Only the `type definitions` group automerges. Merge every other Renovate pull request by hand.
Visual regression reports screenshot differences without failing, and some pull requests need an
exclude list entry before they install.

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
