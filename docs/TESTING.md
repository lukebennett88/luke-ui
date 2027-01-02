# Testing

## Scope

The suite covers each contract whose failure would break consumers, once. Most changes need no new
test. These are all the suites:

| Suite                             | What it protects                                                                 | Where                                                 | Command                                                |
| --------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------ |
| Component behaviour and axe       | Button, the form fields, the dialogs, and Tooltip                                | `core/<component>/*.browser.test.tsx`                 | `pnpm test:browser`                                    |
| Layout                            | `GridItem` placement, and how responsive Box and Bleed props override each other | The Grid, Box, and Bleed component tests              | `pnpm test:browser`                                    |
| Cascade layers                    | The layer order in the built stylesheet                                          | `core/styles/layer-order.browser.test.ts`             | `pnpm test:browser`                                    |
| Page background                   | The base surface fills a page shorter than the window                            | `core/styles/global-styles.browser.test.tsx`          | `pnpm test:browser`                                    |
| [Contrast](#material-contrast)    | Rendered `onSolid` text over solid fills and their control finish                | `core/styles/material-contrast.browser.test.tsx`      | `pnpm test:browser`                                    |
| [Visual](#visual-regression)      | The appearance of every visually meaningful component                            | `visual`-tagged component tests                       | `pnpm test:visual`                                     |
| Theme compiler and pure logic     | Theme generation, contrast validation, responsive values, and prop types         | `src/**/*.test.ts` in `@luke-ui/react`                | `pnpm test:unit`                                       |
| [Theme packages](#theme-packages) | Each published theme input still compiles                                        | `src/input.test.ts` in each theme package             | `pnpm exec turbo run test --filter='@luke-ui/theme-*'` |
| [Packages](#package-consumption)  | The packed packages install, type-check, render, and bundle                      | `core/packed-consumer/`                               | `pnpm test:consumer`                                   |
| Bundled version sync              | `pnpm sync:bundled` updates only the versions it owns, and stops when it cannot  | `.github/scripts/sync-bundled-versions.test.ts`       | `pnpm --filter @luke-ui/workflow-scripts test`         |
| [Docs search](#docs)              | Result ranking, and the searchable text extracted from MDX                       | `apps/docs/src/components/search-*.test.ts`           | `pnpm exec turbo run test --filter=docs`               |
| [Docs Copy Markdown](#docs)       | The write starts during the press, and a failed fetch keeps the clipboard        | `apps/docs/src/lib/copy-markdown.test.ts`             | `pnpm exec turbo run test --filter=docs`               |
| [Playground templates](#docs)     | Every template and the scratch starter compile and render in the Playground      | `apps/docs/src/playground/templates.test.ts`          | `pnpm exec turbo run test --filter=docs`               |
| [Playground history](#docs)       | Loading a template and moving through browser history lose no settled code       | `apps/docs/src/playground/playground-history.test.ts` | `pnpm exec turbo run test --filter=docs`               |

The form fields are Checkbox field, Combobox field, Radio group, Select field, Switch field, and
Text input field. The dialogs are Dialog, its primitives, and Alert dialog, which own focus,
dismissal, and pending behaviour. Any other component can have visual captures and no behaviour
tests.

`pnpm test:code` runs everything except the visual comparison. Type checks, lint, Knip, and the
build cover the rest of the docs site, the reference app, Squint, and the other workflow scripts.

To see which tests exist in `@luke-ui/react`, list their titles. This reads the source, so it needs
no build. Pass a path to narrow the list:

```sh
pnpm --filter @luke-ui/react exec vp test list src/core/button
```

## Before you add a test

Add a test only when every answer is yes:

1. **Does it protect a contract in [Scope](#scope), or a new one of the same weight?** Coverage is
   not a reason.
2. **Would it fail because Luke UI's code is wrong?** Test what Luke UI changes or composes. React
   Aria Components owns its interaction and ARIA semantics. React and the browser need no tests here
   either.
3. **Does the expected value come from outside the code under test?** A test that compares a result
   with the constant or helper that produced it repeats the code.
4. **Does it catch a regression that nothing else catches?** Look at the types, lint, the build, the
   visual captures, and the existing tests first. Two tests can overlap and still each catch
   something the other misses, such as a default value and a controlled one. When a test already
   covers the workflow, extend it.

```ts
// Repeats the code: it passes whatever the default is, right or wrong.
expect(foundation.light.color.backdrop).toBe(defaultBackdrop.light);

// Independent: WCAG sets 4.5, not the compiler.
expect(contrastRatio(text, fill)).toBeGreaterThanOrEqual(4.5);
```

For a bug fix, add a regression test when a plausible change could bring the bug back and nothing
else would fail.

Then keep the test count down:

- **One test covers one workflow:** the setup, the actions, and every assertion that proves it. Do
  not write a test for each assertion.
- **Repeat a test only over inputs that can change the result,** through a different code path or a
  different value. Loop over themes, modes, and semantic roles when their colours decide the
  outcome, as [Material contrast](#material-contrast) does. Forced colours use system colours, so
  one appearance is enough.
- **Assert an absence only where the thing can appear,** such as a marker that a required field
  shows and an optional one does not. Do not test that a removed prop, token, or name stays removed.
- **Delete as you go.** When a change replaces or removes behaviour, delete its tests in the same
  change. When you find an existing test that fails the questions above, report it instead of
  copying it. Delete a test for behaviour that stays only when another check catches the same
  regressions.

## Test types

Choose the smallest test that proves the contract:

- **Pure logic**, including validation cases and return values: a Node unit test (`*.test.ts`). Keep
  it out of browser tests, even when the code serves a component.
- **Component behaviour and axe**: a component test (`*.browser.test.tsx`) in Chromium. A component
  keeps its behaviour, axe, and visual captures in one file.
- **Meaningful appearance**: a `visual`-tagged component test. See
  [Visual regression](#visual-regression).
- **Public type contract** that can regress while compilation succeeds, such as a union widening: a
  unit test. See [Type contracts](#type-contracts).

The [packed-consumer harness](#package-consumption) and the [theme input tests](#theme-packages) are
the only other test types. Do not add another.

## Component tests

- **Queries:** Locate an interactive control by its role and accessible name, such as
  `getByRole('combobox', { name: 'Country' })`, not with `querySelector`. Use a DOM selector only
  for structure that has no role, such as a wrapper, a decorative node, or a pseudo-element.
- **No test-only production code:** Give every production prop, export, context default, and code
  path a production caller. Do not add one to make a test easier, such as a cache-reset export. If
  production would not keep the code with every test deleted, it does not belong there. Exercise the
  real loading and rendering path, and supply fixtures through the seams the product uses.

Import components from public package exports and test utilities relatively. Mount with `render()`.
Assert observable public behaviour with `userEvent` and local setup, not private functions,
implementation details, or incidental styling. Read computed styles only when layout, a semantic
colour, or an interaction state is the contract.

Parameterise with a `for…of` loop that calls `test()` or `describe()`, with the distinguishing value
in the title. Do not use `test.each`, `it.each`, or `describe.each`.

```ts
for (const ratio of ratios) {
	test(`locks the frame to ${ratio}`, () => {
		// …
	});
}
```

Keep the test, fixture, and contract choice in the component's test file. Shared assertions take
concrete elements and values.

### Browser gotchas

- **Colours:** Controls transition their colours, so a read straight after a state change is
  interpolated. Use `settledSurfaceColors` from `test-utils/surface-colors.ts`, and set hover or
  pressed with `setInteractionState`.
- **Media:** Emulate media features through `test-utils/emulate-media.ts`. Chromium ignores emulated
  `pointer`, so call `emulatePointer('coarse')` and restore `emulatePointer('fine')` after the test.
  It also reports `hover: none`.
- **Screen width:** Vitest's 414px iframe would make `useIsMobileDevice` report a phone, so
  `@luke-ui/react` browser setup pins a desktop `screen.width`. Call `mockScreenWidth` for tray or
  mobile-modal cases.
- **Fonts:** Setup loads the fonts the theme packages ship: Geist, Geist Serif, and Geist Mono for
  the Paper fixture, and Bricolage Grotesque, Public Sans, and DM Mono for Tactile. Do not override
  component font styles in the harness. For layout that depends on font metrics,
  `await loadFixtureFonts()` and compare with the family's Capsize cap height and measured
  baselines, not the CSS under test.
- **Private custom properties:** Tests use the built stylesheet, but their own `.css.ts` imports
  compile with debug identifiers, so an imported `createVar` names a different property. Give the
  property a stable name in source, as `core/styles/surface.ts` does for
  `--luke-internal-foreground-*`. Import helpers from a plain `.ts` module, because a `.css.ts`
  module that exports a function fails to load.

## Timing and synchronisation

Wait for the event or observable state the test needs. Do not sleep with `setTimeout`, a fixed
`delay()`, or a guessed frame count.

- Control asynchronous completion, such as with a promise gate or an injected clock, or assert the
  result with polling assertions.
- An absence after an arbitrary delay proves nothing. Control the event or clock, or await the
  completed operation, including a failure outcome.
- Use fake time when elapsed time is the contract, such as a debounce or a timeout. Advance it
  deliberately, test the boundary when it matters, and restore real timers.
- Wait for an input's effect before sending an input that depends on it. Independent native discrete
  key events can be batched when the test asserts the final outcome.
- Prefer explicit animation completion to guessed milliseconds, and use frame synchronisation only
  where rendering matters.

A failure deadline is not a sleep. `timeout`, `expect.poll`, execution limits, and visual-capture
animation waits are fine. Do not inflate a timeout to hide a slow or broken dependency. Comment an
unusually large deadline with the slow step it covers.

## Accessibility

Run axe with `expectNoAxeViolations` once in each behavioural component test file, on a scene that
shows the component's main states. Axe is a floor, so add behavioural assertions for contracts it
cannot express. For text over a gradient or a translucent layer, such as the control finish, axe can
return `incomplete`. Measure the pixels behind it with `lowestRenderedTextContrast`.

## Material contrast

`defineTheme` checks token colours and does not see `controlFinish`, so
`core/styles/material-contrast.browser.test.tsx` measures the painted result. It checks `onSolid`
text at 4.5:1 in every role's rest, hover, and pressed solid, in light and dark, for Paper, Tactile,
and a custom theme with overlapping gradient layers. It also presses a low Button inside every role
solid, because that Button paints the `recessed` finish twice. A failure names the theme, mode,
role, state, ratio, and pixel.

A pass covers only those combinations. It says nothing about disabled controls, forced colours, a
High Button's shadow, or other text and layers an application adds.

To run the suite on another theme, in a checkout of this repository:

1. Add its `ThemeInput` to `fixtureThemes` in `core/test-utils/fixture-themes.ts`, with a unique
   `name`.
2. Add its `fixtureThemes` key to `appearances` in the suite, once for each mode.
3. Run the suite:

   ```sh
   pnpm exec turbo run test:browser:run --filter=@luke-ui/react -- src/core/styles/material-contrast.browser.test.tsx
   ```

## Visual regression

Capture each visually meaningful component in its representative fixture across Tactile light,
Tactile dark, Paper light, and Paper dark. Keep one scene per component and put its states in it:
set hover and pressed with `setInteractionState`, and focus one control with `focusViaKeyboard`. Add
a scene only for an appearance that cannot share the page with the first, in one appearance unless
the theme changes what it shows:

- An open list or tray.
- Forced colours, for a control that shows its state with a fill. Assert the system colours in a
  behaviour test instead when one or two values prove it.

Captures always run with reduced motion, so a reduced-motion scene shows nothing new.

Comparison is per-pixel with no mismatch allowance. Remove nondeterminism instead of adding one.

`render()` uses React-owned copies of the theme inputs in `src/theme/__fixtures__/`. Only their
solid fills, on-solid text, and control finish must match the published packages. No test checks
that. [`VISUAL_TESTING.md`](./VISUAL_TESTING.md) owns the rendering environment, baseline, and
review workflow.

## Type contracts

Use `expectTypeOf` for positive shape and equality contracts. Use `assertType` with
`@ts-expect-error` for rejected values and prop combinations. Put both inside `test()` blocks. Do
not wrap rejected assignments in a runtime `expect` just to create an assertion or keep consts
referenced.

## Package consumption

`packages/@luke-ui/react/src/core/packed-consumer/` installs the packed React, Paper, and Tactile
packages in consumers outside the repository, so workspace links cannot satisfy imports. It needs
network access. Run it with `pnpm test:consumer`.

Keep it to the package boundary: tarball contents, dependencies, peers, assets, server rendering,
client builds, hydration, types, published samples, and what small imports bundle. Component
behaviour belongs in component tests.

`theme-packages.test.ts` is a smoke test for each packed theme package. It checks the tarball,
export resolution with valid peers, the stylesheet's theme class, and that a Vite build keeps the
stylesheet and its fonts. Keep it to those checks.

- **Floors:** One consumer installs the lowest version each peer range allows and the first release
  of `MINIMUM_TYPESCRIPT`. Change a peer range or `MINIMUM_TYPESCRIPT` only when the harness passes
  with the new floor.
- **Bundle boundaries:** A runtime import must not pull in theme-generation code, styling-authoring
  code, or components it does not render. When a boundary check fails, fix the import graph. Move a
  boundary only when the flagged code has intentionally become runtime code.
- **Registry runs:** Set `LUKE_UI_REACT_SPEC` to a published version or dist-tag to test React from
  the registry with the latest published Tactile. Set `LUKE_UI_TACTILE_SPEC` as well when that React
  needs another Tactile version, such as a snapshot. A registry run skips the theme package checks.

## Theme packages

Each theme package's `src/input.test.ts` compiles its published input with `defineTheme`, so a
contract or gate change that rejects Paper or Tactile fails there, not only against the React
fixture copies. Compiler behaviour, such as rejecting a custom surface, belongs in the React unit
tests.

## Docs

Docs examples must type-check and build. Run the docs app's Node unit tests with
`pnpm exec turbo run test --filter=docs`, which prepares the generated files they read.

The Copy Markdown test replaces the clipboard with a stand-in that rejects a write started after the
press. It does not run a browser, so check a change to `copyMarkdown` by hand in Safari with a
response delayed by at least six seconds.

The Playground template test uses the real compiler and generated module list, because type checking
accepts an import that the preview cannot run. It covers a new entry in `templates` without a
change.

The Playground history test runs the controller with fake time and stand-ins for the editor, the
browser, and the preview, and checks the order and number of updates each one receives.

No test runs Monaco, its undo history, the template gallery, the router, the preview frame, or a
template's effects and interactions. Check a change to those in a browser.
