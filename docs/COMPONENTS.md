# Components

## Components and primitives

Start with the normal component entrypoint. Drop down to a primitive under
`@luke-ui/react/primitives/*` only for a custom composition the component API does not cover. A
primitive is a lower-level composition API, not a simpler implementation. Foundational components
such as `Text`, `Icon`, `Heading`, and `Box` stay normal component entrypoints.

```ts
import { Button } from '@luke-ui/react/button';
import { ComboboxRoot } from '@luke-ui/react/primitives/combobox';
import { Field, FieldLabel } from '@luke-ui/react/primitives/field';
import { TextInputRoot } from '@luke-ui/react/primitives/text-input';
import { Text } from '@luke-ui/react/text';
```

Import each primitive entrypoint explicitly. Do not add a root `@luke-ui/react/primitives` barrel.

## Adding a component or primitive

Copy an existing one and change it:

- **Component:** [`Lockup`](../packages/@luke-ui/react/src/core/lockup/lockup.tsx) has its own
  recipe, a visual capture, and a [guide](../apps/docs/content/docs/components/layout/lockup.mdx).
- **Primitive:** the [Dialog primitives](../packages/@luke-ui/react/src/core/dialog/primitive/) keep
  one file per part and share a `styles.css.ts`.

Then work through these steps. Each one names the check that fails when you miss it, or says that
nothing reports it. Root `pnpm run check` runs all of these checks except the CI one in step 4 and
the docs build in step 6, which CI also runs. Paths starting with `src/` are in
`packages/@luke-ui/react/`, and paths starting with `components/` are in `apps/docs/content/docs/`.

1. Write the source in `src/core/<name>/`, or `src/core/<family>/primitive/` for a primitive, with
   [JSDoc](DOCUMENTATION.md#comments-and-jsdoc). Nothing reports missing JSDoc.
2. Import each style module in `src/core/styles/modules.css.ts`,
   [after the modules it overrides](STYLING.md#structure). The build fails and names a module you
   leave out, unless another listed style module imports it, or a family whose modules are not
   together. Nothing else checks the position.
3. Name every public export in `src/exports/<name>.ts`, or `src/exports/primitives/<name>.ts`. Knip
   reports source files that no entrypoint reaches.
4. Build the package and commit the new `package.json#exports` entry. CI fails without it. See
   [Generated exports](#generated-exports).
5. Write a guide at `components/<group>/<name>.mdx`, following
   [MDX page structure](DOCUMENTATION.md#mdx-page-structure). `check:docs` reports an entrypoint
   with no guide, a missing required section, a props type missing from `## API`, and any other
   export that no page names.
6. Open the guide with an example at `apps/docs/src/examples/<name>/basic.tsx`. A primitive can use
   `<name>-primitive/basic.tsx` instead. `check:docs` fails when the guide does not open with that
   example, and the docs build fails when the file is missing.
7. Add the guide to `components/meta.json`, under its category and in alphabetical order.
   `check:docs` fails when the entry is missing. Nothing checks the category or the order.
8. Add a thumbnail to `apps/docs/src/components/component-thumbnails.tsx`. Without one, the guide's
   card on the Components page has no picture, and nothing reports it.
9. Add a visual capture, and behaviour tests when [Testing](TESTING.md#scope) calls for them.
   Nothing reports a missing capture or test.
10. Add the entrypoint and any new stylesheet to the lists in
    [Styling](../apps/docs/content/docs/docs/styling.mdx#load-only-the-styles-you-use). `check:docs`
    names each missing or outdated entry.
11. Update the guides that name components: the suites in [Testing](TESTING.md#scope), and the
    public recipes and `slot` rules in [Public API](PUBLIC_API.md). Nothing checks these lists.

To add an export to an existing entrypoint, such as `GridItem` in `src/exports/grid.ts`, follow the
steps that apply and add its props type to the existing guide's `## API` section.

## Package structure

[Architecture](ARCHITECTURE.md#react-library) owns source zones, functional ownership, and
dependency directions.

Public subpath modules live under `src/exports/`, flat for single-segment subpaths such as
`src/exports/button.ts` and nested for grouped ones such as `src/exports/primitives/button.ts`.
Implementation lives under `src/core/`.

A component directory contains `<component>.tsx`, `recipe.css.ts` for its public recipe,
`styles.css.ts` when private styling is needed, and `<component>.browser.test.tsx` for behaviour,
axe, and visual captures when [Testing](./TESTING.md#scope) calls for one. Multi-part primitives
keep a file per part. New primitives live in `src/core/<family>/primitive/`, alongside any composed
control. Existing families may still use `src/core/primitives/`.

### Generated exports

The React package's `package.json#exports` map is the public subpath contract. `vp pack` writes it
from the files in `src/exports/` and the [component stylesheets](STYLING.md#component-stylesheets),
so do not edit it by hand. After adding or removing either, build the package and commit the change
to `package.json`:

```sh
pnpm exec turbo run build --filter=@luke-ui/react
```

Root `pnpm run check` also updates the map, but passes even when you have not committed the change.
CI fails when the build changes a tracked file. Keep the `stylesheet` build entry excluded from the
public map in the package's `vite.config.ts`.

Vanilla Extract serialises recipes to the private `#recipe-engine` specifier, and utilities to
`#responsive-engine`. Pack and Vitest alias them to `recipe-engine.ts` and `responsive-engine.ts` in
`src/core/styles/`.

## Icons

Icon SVGs live in `packages/@luke-ui/react/icons`. After adding, renaming, or removing one,
regenerate the icon masks and the `iconNames` union:

```bash
pnpm --dir packages/@luke-ui/react run generate:icons
```

The generated `iconNames` export drives the docs gallery at `/components/visuals/icon#icon-gallery`,
so a new icon needs no other change.
