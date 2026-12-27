# Styling

`@luke-ui/react` styles with Vanilla Extract. Public component APIs, utility props, cascade layers,
and token custom properties are the stable contracts. Vanilla Extract types are not published.
Consumers import `@luke-ui/react/stylesheet.css`, or the
[component stylesheets](#component-stylesheets) they need, and one theme stylesheet, and set the
theme's identity class on `<html>`. Nothing injects styles at runtime.

## Structure

Paths are relative to `packages/@luke-ui/react/src/`.

- Colocate a public `recipe.css.ts` and a private `styles.css.ts` beside their component or
  primitive under `core/`. Shared styling helpers live in `core/styles/`.
- Author recipes with `core/styles/recipe.ts`. Components import the runtime from
  `core/styles/recipe-engine.ts`.
- The theme runtime, `exports/theme.ts`, never reaches a compiler module.

`core/styles/modules.css.ts` imports every shipped style module. Within a layer, later
equal-specificity rules win, so list overridden modules first — for example `text/recipe.css` before
`code/recipe.css` and `kbd/recipe.css`. Inherited custom properties ignore source order. The build
fails when the stylesheet does not import a style module's CSS, directly or through another style
module. Without that import the CSS would still ship, but its position would depend on the order of
the component entrypoints.

### Component stylesheets

The build also writes one stylesheet per component family to `dist/styles/`, for applications that
load only the components they use. `button.css` holds the CSS of `button/`, `primitives/button/`,
and `pending-spinner/`. `global.css` holds the global styles, and `box.css` the utilities. The
`componentStylesheetsPlugin` in the package's `vite.config.ts` maps each folder to its file.

Each file is one unbroken slice of `stylesheet.css`, so any set of them, loaded in the same order,
cascades exactly as the full stylesheet does. The build fails when a family's modules are not
together in `modules.css.ts`, or when the slices do not add up to `stylesheet.css`.

Component JavaScript never imports CSS, so a server can load the package without bundling it, and
the application owns the order. Do not give each module its own cascade layer to make the order
automatic. Layers outrank specificity, and `!important` reverses them, so loading skeleton masks
would lose to earlier modules. Decision record:
[#1050](https://github.com/lukebennett88/luke-ui/issues/1050).

## Themes

`@luke-ui/react/theme/compiler` is the only theme-authoring entry. Its `defineTheme(input)` is pure
and Node-compatible, and throws on invalid input, missed WCAG 2.2 AA contrast, or unsolvable
interaction tints. `ThemeFoundation` and `buildTheme` are internal. Keep the runtime entry,
`@luke-ui/react/theme`, free of theme generation, colour solving, Capsize, and Node-only code. The
packed-consumer harness checks its import graph. See
[Theme colour generation](../packages/@luke-ui/react/src/theme/README.md) for the colour pipeline.

No generated value references another token, so `font.family.display` is a literal copy of a family,
never a `var()`.

Capsize trims are private `--luke-internal-font-<style>-*` variables, named in
`theme/capsize-trim-vars.ts`. The theme stylesheet writes them from font metrics and `Text` reads
them. Trimmed text makes a gap the visible space between cap heights and baselines, so match an
untrimmed site by comparing rendered gaps, not CSS values. See
[Text trimming](../apps/docs/content/docs/components/typography/text.mdx#trimming).

Public tokens are theme-dependent semantic values and shared fixed measurements that applications
demonstrably align with. Component-specific geometry, such as the Combobox action size and Icon
sizes, is a private constant in its component family. Cross-control dimensions, including the
minimum target, live in `core/sizing/`. `Box` values derive from `vars`, so removing a token removes
its `Box` value. Decision record: [#716](https://github.com/lukebennett88/luke-ui/issues/716).

Author `shadow.*` and `controlFinish.*` per mode as final CSS values. Components pick semantic
tokens and never branch on theme identity. A component keeps its essential state distinctions when
every shadow and finish is `none`, which the `flat` test appearance checks.

React's visual suite compiles its own copies of the Tactile and Paper inputs from
`theme/__fixtures__/`, so they may diverge from the theme packages.

Generated theme CSS is unlayered and scopes every rule to `:where(html).luke-ui-theme-<name>`, with
no `:root` fallback. Theme-wide, base light, and `prefers-color-scheme: dark` rules are (0,1,0).
Explicit `[data-color-mode]` rules are (0,2,0), so they beat the media rule. They match `<html>`
only, so a page has one colour mode, and overlays portalled to `<body>` inherit it. Every mode rule
declares every mode token and sets `color-scheme`. A panel that contrasts with the page uses
[surface pairing](#surface-pairing), not a second mode.

## Global styles

`core/styles/global-styles.css.ts` is the only module that styles the document. Its rules sit in
`luke-ui.reset` and use `:where()` for zero specificity. Comments in the module explain each rule.

A global rule must correct a cross-browser difference or replace a default almost every application
overrides, without erasing native structure such as heading sizes, list markers, table spacing, or
button chrome. Everything else belongs in the component:

- A component that renders a native element with UA styles, such as `<button>`, `<p>`, or `<ul>`,
  sets the declarations it depends on in its own recipe.
- A pressable control spreads `pressFeedback` from `core/styles/press-feedback.ts`.

Decision record: [#717](https://github.com/lukebennett88/luke-ui/issues/717).

The global focus ring follows only the native `:focus-visible`. A recipe that rings from React
Aria's `data-focus-visible` draws on the element that should show the ring. Keep exactly one focus
indicator per control. Remove an `outline: none` only when nothing else would draw a second ring.

## Cascade layers

The public stylesheet, and each component stylesheet, starts with one order statement, built from
`core/styles/layer-names.ts`:

```css
@layer base, luke-ui;
@layer luke-ui {
	@layer reset, recipes, utilities;
}
```

`base` belongs to the consuming app, such as Tailwind Preflight. Luke UI declares it but never
writes to it, which pins it below `luke-ui`. A consumer's first `@layer base` would otherwise create
it last, above every recipe. The build prepends the statement and strips Vanilla Extract's
per-module `@layer` statements, so nothing creates a layer first. Tailwind CSS v4 applications
declare `@layer theme, base, luke-ui, components, utilities;` before any stylesheet import, or
import order decides whether Tailwind's `utilities` beats `luke-ui`.

Author component CSS with one of:

- `recipe()` — component visuals with selection and variants.
- `style()` — one private class with no selection (scopes, markers, implementation classes).
- `globalStyleInLayer()` — a global selector, for the global styles and for component-owned
  descendant or combinator selectors. It is the only helper that takes a layer, and it cannot target
  `base`. The others write to `recipes`.

`utilities` holds `Box` and the other utility props. Put overrides that must beat recipes there. Use
`!important` only to beat unlayered or inline styles. Under `!important` the layer order reverses:
earlier layers win, and unlayered CSS ranks below every layer. Exceptions: `focusRing()`'s
ring-colour reset (see [Focus ring context](#focus-ring-context)), and loading skeleton masks that
must stick on wrapped children, which use `!important` in `recipes`.

## Motion

Each component owns its reduced-motion behaviour. The stylesheet has no global motion rule, so it
never disables an application's animations. Under `prefers-reduced-motion: reduce`:

- Keep short colour, border, shadow, and opacity transitions. Button states settle immediately so
  the registered state layer does not blend between hover and pressed.
- Remove or replace spatial movement, scaling, pulsing, and looping. Build overlay motion with
  `overlayMotion` from `core/styles/overlay-motion.ts`, which keeps the fade and drops the movement.
- Keep loading states understandable. `LoadingSpinner` shows a static arc and `LoadingSkeleton` a
  static placeholder.
- `ScrollFade`'s scroll-linked animation is exempt, because it tracks scroll position, not time.

A `[data-entering]` or `[data-exiting]` selector that sets `transition` outranks the plain class, so
restate the reduced-motion value there too.

## Forced colours

Under `forced-colors: active`, use system colours such as `Canvas`, `CanvasText`, `Highlight`, and
`GrayText`.

- Chromium paints a `Canvas` backplate behind text, so text on a `Highlight` fill disappears. An
  element that draws text on `Highlight`, such as a selected list box item, sets
  `forced-color-adjust: none` and both colours.
- `forced-color-adjust` inherits, so an element that holds arbitrary content also resets that
  content's colour, background, and border colour with `!important`, or a nested `Text` keeps its
  theme colour.
- A checked Checkbox's mark is an SVG stroked with `currentColor`, which has no backplate, so the
  box needs no opt-out.
- A forced rule must match every state selector that sets an author colour. Otherwise the more
  specific state rule wins, and the browser forces its fill to `Canvas`, or keeps the author colour
  under `forced-color-adjust: none`. Checkbox, Radio, and Switch build theirs with
  `chosenForcedSelectors` from `core/primitives/field/choice-control.css.ts`.

### Icons

`Icon` paints its mask with `background-color`, so a rule that clears descendant backgrounds must
leave `Icon` out. A component that owns a decorative icon, such as the field error, does not render
`Icon`. It spreads `iconMaskStyle()` from `core/icon/mask-style.ts` into its own part and passes a
mask from the generated `iconMaskUrls`. That module explains how a masked icon survives forced
colours and print.

## Recipes

Public recipes export from the owning component or primitive entrypoint, separate from layout
utilities. Build every recipe with the internal `recipe()` engine, which wraps every style in the
`recipes` layer. A recipe that maps its value onto a different value of a shared recipe is a plain
function in `recipe.ts`, such as `linkRecipe`.

Pass optional `className` into the recipe, which appends it after its own classes:

```tsx
<blockquote className={blockquoteRecipe({ className })} />
<ToggleButton className={buttonRecipe({ appearance, className, size, tone })} />
```

Use `cx()` only to mix a recipe result with another non-consumer class, such as a `style()` class.

### Single-part recipes

A single-part recipe takes `base`, `variants`, `defaultVariants`, and `compoundVariants`, and
returns one class string.

### Slotted recipes

A multi-part recipe takes `slots` instead of `base`. Choose variants once at the outer call. Each
slot function accepts only `{ className }`:

```tsx
export const fieldRecipe = recipe({
	slots: { label: {}, message: {}, root: {} },
	variants: { tone: { description: { message: {} } } },
} as const satisfies SlottedConfigInput);

const { label, message, root } = fieldRecipe({ tone: 'description' });
<div className={root()}>
	<label className={label()}>Email</label>
	<p className={message({ className })}>We will send your receipt here.</p>
</div>;
```

Apply `as const satisfies SlottedConfigInput` at the definition site to keep literal names and
type-check every style.

Slotted recipes have no `compoundVariants`. Put a style two slots share in a plain object that each
slot spreads. Overlapping properties resolve from every slot's base to every slot's variants, but
only for style objects. A pre-built class string keeps the source position where it was first
emitted.

### Deriving variant types

Derive the variant type from the built recipe, never a hand-written interface:

```ts
export type ButtonRecipeVariants = RecipeSelection<typeof buttonRecipe>;
```

`RecipeSelection` contains only variant keys, not `className`.

### Shared input-state selectors

Field-control recipes take state selectors from `core/styles/input-states.ts`. Control-specific
selectors stay in the owning recipe.

```ts
import { composeInputStateSelectors, descendantDisabledSelector } from './input-states.js';

const { disabled, focusWithin, hover, invalid, readOnly } = composeInputStateSelectors();
```

Text Input and Combobox spread the recessed well that `fieldChrome` in `core/styles/field-chrome.ts`
draws from those selectors. Raised is for acting and recessed is for entering, so a button inside or
beside a field stays a button. The Select trigger is a standard Button with a Text Input's height,
radius, and text inset. The Combobox toggle spreads `standardButtonSurface`. A placeholder paints
`color.foreground.placeholder`, never `foreground.secondary`.

Every field control follows one model:

- Hover paints `border.control.hover`, never while read-only or disabled.
- Focus adds the ring and leaves the border alone.
- Invalid comes last, so its danger border survives hover, focus, and read-only. The border keeps
  its width, because the field's error message carries the non-colour cue. A standalone `TextInput`
  may have no message, so it adds an inset ring.
- Read-only comes up flush: the base surface and `border.control.rest`, with no inset shadow or
  finish.

Pass `extraStates` for a state the defaults miss, such as a bare `<input>` that is itself
`:read-only`. Use the group's data attributes, such as `data-disabled` and `data-invalid`, rather
than `:has()`, which cannot tell a disabled control from one that contains a disabled button. Use
`descendantDisabledSelector` to style a part when an ancestor control is disabled.

## Styling utilities

`core/styles/utilities.css.ts` defines the package-internal utilities that `Box` and the layout
components apply. There is no `@luke-ui/react/styles` JavaScript subpath or public `createSprinkles`
export. Values can land on inline `style`, which is acceptable for the highest-priority escape
hatch.

`Box` is the public layout and appearance escape hatch. It has no typography or text colour props,
so use `Text` or `Heading`. Its `backgroundColor` sets the paired text colour. See
[Surface pairing](#surface-pairing). Keep other component props to variants and behaviour, not style
props.

Use CSS-native values, such as `space-between`, not `between`. Semantic colour, typography, and
pseudo-state properties are excluded. Custom styling uses typed `vars`:

```tsx
import { vars } from '@luke-ui/react/theme';

return (
	<div
		style={{
			backgroundColor: vars.color.background.surface.subdued,
			color: vars.color.foreground.primary,
		}}
	>
		Custom content
	</div>
);
```

### Spacing and containers

`vars.space['16']` is a fixed 1rem reference measurement that scales with the root font size. Zero
stays outside `vars.space`, and themes cannot redefine the steps. Build literal scales such as
`vars.space` and `vars.controlSize` with `literalScale` from `theme/literal-scale.ts`, so numeric
keys (CSS pixels at a 16px root) and `rem` values cannot drift. Keep logical properties and `bp*`
conditions, with no `px`/`py` shorthands.

`container.*` presets set a fixed `rem` maximum inline size and a local container-query boundary,
with no theme variable family.

### Layout values

Layout props accept closed vocabularies with no length scale. The hosted
[Layout](../apps/docs/content/docs/docs/layout.mdx#spacing-and-sizing) page lists the spacing,
sizing, and flex values, and `core/styles/utilities.css.ts` defines every value. Each property sets
its value through a variable, so narrowing a scale changes types, not emitted CSS.

One engine serves the utilities, `Bleed`, and `Grid`. `core/styles/define-responsive-property.ts`
defines a property's variables and classes at build time, and `core/styles/responsive-engine.ts`
applies them at runtime. When you add a longhand to `utilities.css.ts`, also add it to
`longhandGroups`, whose comment explains how overlapping properties cascade.

There is no `flex` shorthand prop, because it silently resets basis and shrink. `flexGrow="1"` is
usually enough. Add `flexBasis="0"` only when items must share space regardless of content, and
`flexShrink="0"` to stop an item shrinking. Do not reintroduce the shorthand through `style` without
a demonstrated need.

Put a one-off length, percentage, or CSS function on `style`, such as
`style={{ maxInlineSize: '42rem' }}` or `vars.controlSize['40']`. Author a responsive one-off in CSS
through `className`. See [Responsive values](#responsive-values).

### Control recipe sizes

[PUBLIC_API.md](PUBLIC_API.md#control-sizing) owns the `size` and `Form.controlSize` contract. Each
size selects a complete recipe that owns its typography, icons, and alignment. At a 16px root,
Buttons and fields keep 32px and 40px geometry, and Checkbox and Switch keep 16px and 20px
indicators. Buttons use `xsmall` icons and spinners at both sizes. Field controls use `xsmall` icons
at `small` and `small` icons at `medium`.

A `small` text-entry control spreads `touchInputTypography` from
`core/primitives/text-input/styles.css.ts`, so iOS Safari does not zoom into it on focus.

`ControlSizeContext` carries inherited defaults. Composed components pass an omitted size through
until the owning primitive resolves it. Control-specific contexts preserve explicit part overrides
and carry resolved sizes through Select and Combobox portals.

Icon size context is CSS. A recipe spreads `iconSizeVars(size)` from `core/icon/icon-sizing.ts` to
size the icons and spinners inside it. Inheritance follows the DOM, so a portalled part such as a
list box item sets its own. `--luke-icon-size` and `iconSizeVars` are public.

### Surface pairing

`surfaceStyle(background)` in `core/styles/surface.ts` pairs a recognised opaque background with its
text colour. It also sets the private context that text, focus rings, and low Buttons inside the
surface read. Comments in that module explain what each kind of surface sets.

- Spread `surfaceStyle()` into the same rule, condition, or state selector that sets the background.
  Never set a recognised background without it. Controls pair their fill in every interaction state.
- Text a component draws on whatever surrounds it, such as field labels and errors, text actions,
  and Prose links, reads `contextualForeground()`, or `contextualDisabledForeground()` when it is
  disabled.
- An element that stops painting its fill, as inline `Code` does inside `pre`, spreads
  `transparentSurfaceStyle()`.
- Fills that hold no text, such as the switch and the loading skeleton, keep their own colours.

A role's colour collapses to on-solid on a solid fill, so a state cue cannot be hue alone. Text
Links toggle the underline on hover and press. A field error adds an icon hidden from assistive
technology.

A background outside the pairing, such as raw `vars` in custom CSS, an image, or a gradient, sets no
foreground, low Button, or focus ring context. Anything inside it reads the nearest managed surface.

A low Button paints the nearest managed surface's rest, hover, and pressed fills, and paints a
finish only over a role solid. `core/styles/surface.ts` gives the reasons. Comments in
`core/primitives/button/recipe.css.ts` explain the fill, state layer, finish, and resting edge of
each prominence. See
[Interaction states](../packages/@luke-ui/react/src/theme/README.md#interaction-states) for how the
compiler gates state fills and tints.

A high Button keeps its own solid pairing, so a neutral high Button on `accent.solid`, or a danger
one on `danger.solid`, paints its parent's fill. This known limitation is deliberate. See
[#1023](https://github.com/lukebennett88/luke-ui/issues/1023).

#### Focus ring context

Draw every focus ring with `focusRing()` from `core/styles/focus-ring.ts`. A ring sits outside its
element, so it takes the colour that the parent's fill sets: on-solid on a role solid, and
`color.focus` elsewhere. `surfaceStyle()` sets that colour, so a recipe never picks one. The module
explains the `!important` reset that keeps an element's own fill from recolouring its ring.

### Responsive values

Use object notation keyed by `initial` and the `bp*` names from `theme/breakpoints.ts`. Values
cascade upward.

Write size queries as `@container`. The reset makes `:where(:root)` an inline-size container, so an
unnamed query measures the nearest ancestor size container, normally the root, never the viewport.
Keep `@media` for environmental conditions such as `prefers-reduced-motion`, `forced-colors`, and
`hover`. A container query with no container silently never matches. Adding a size container changes
what unnamed queries and responsive props inside it measure, and a `container-name` does not prevent
that. To measure a specific container, name it and query it by name.

Build a responsive one-off's `@container` query from `breakpoints` so it switches with the utility
props:

```ts
// settings-layout.css.ts
import { breakpoints } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

export const sidebar = style({
	inlineSize: '100%',
	'@container': {
		[`(inline-size >= ${breakpoints.bp768}px)`]: {
			inlineSize: '15.25rem',
		},
	},
});
```

```tsx
<Box className={styles.sidebar} flexShrink="0">
	{navigation}
</Box>
```

## Implementation rules

- Use CSS logical properties such as `margin-inline-start`, `block-size`, and `inset-inline`.
- Use `cursor: pointer` only on links.
- Align variant names with public props, such as `size` and `tone`.
- Name boolean props `is*` or `should*`.

## Docs app styling

In repository apps, use Luke UI components and layout primitives (`Button`, `Text`, `Box`, `Stack`,
`Cluster`, `Grid`) for chrome, spacing, and alignment. Use an app-local `*.css.ts` file only for
what they cannot express, such as container queries, separators, specialised interaction states,
positioning, and motion. Never recreate Button, Text, or Box styling there.

In the docs app, import a generated class from the component or route that applies it.
`apps/docs/src/styles/app.css` adds a `components` layer above `luke-ui` and imports no Tailwind or
Fumadocs CSS. Docs code never writes to Luke UI's layers. The `@import 'tailwindcss'` line in
`apps/docs/content/docs/docs/styling.mdx` is a teaching example, not a docs-app dependency.

Author docs styles with the helpers in `apps/docs/src/styles/layered-style.ts`, which add the layer:

- `style()` and `globalStyle()` write to `components`. Use them for docs-owned UI.
- `baseStyle()` writes to `base`. Use it for a default that Luke UI styles may override, such as the
  root route's body layout.

Vanilla Extract's own `globalStyle` writes unlayered CSS, which beats every layer. Use it only for a
rule that must stay unlayered, and import it as `unlayeredGlobalStyle`. Write `'@layer'` by hand
only where the helpers cannot, such as in a composed class list or `styleVariants`, and add a
comment that says why.
