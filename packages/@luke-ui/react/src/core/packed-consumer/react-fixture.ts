/**
 * The React consumer: an app the server renders and the browser hydrates, typed usage of every
 * public entrypoint, and one entry per bundle boundary. It needs only `@luke-ui/react`.
 */

import type { ConsumerFixture, Manifest, PackedPackage } from './environment.js';

export interface BundleBoundary {
	/**
	 * Public entrypoints whose components the import renders, apart from its own. Add one only when
	 * the component starts rendering it.
	 */
	composes: Array<string>;
	/** The public entrypoint under test. */
	entry: string;
	exportName: string;
}

/** Small runtime imports, each checked for what it bundles. */
export const bundleBoundaries: Array<BundleBoundary> = [
	{ composes: ['text'], entry: 'blockquote', exportName: 'Blockquote' },
	{
		composes: ['loading-spinner', 'primitives/button', 'text', 'visually-hidden'],
		entry: 'button',
		exportName: 'Button',
	},
	{
		composes: ['primitives/field'],
		entry: 'checkbox-group',
		exportName: 'CheckboxGroup',
	},
	{ composes: [], entry: 'box', exportName: 'Box' },
	{ composes: [], entry: 'form', exportName: 'Form' },
	{ composes: [], entry: 'theme', exportName: 'vars' },
];

/** The consumer entry, below `entries/`, that imports one bundle boundary. */
export function boundaryEntry({ entry, exportName }: BundleBoundary): string {
	return `${entry.replaceAll('/', '-')}-${exportName}`;
}

/** The consumer entry, below `entries/`, that imports only `defineTheme`. */
export const DEFINE_THEME_ENTRY = 'define-theme';

export function reactFixture({ installSpecs, manifest }: PackedPackage): ConsumerFixture {
	const files: Record<string, string> = {
		'all-entries.ts': allEntriesSource(manifest),
		'app.tsx': TYPED_APP,
		'build-app.mjs': BUILD_APP,
		[`entries/${DEFINE_THEME_ENTRY}.js`]: `export { defineTheme } from '@luke-ui/react/theme/compiler';\n`,
		'index.html': CLIENT_HTML,
		'measure-bundle.mjs': MEASURE_BUNDLE,
		'render.mjs': RENDER,
		'src/app.js': APP,
		'src/entry-client.js': ENTRY_CLIENT,
		'src/entry-server.js': ENTRY_SERVER,
	};
	for (const boundary of bundleBoundaries) {
		files[`entries/${boundaryEntry(boundary)}.js`] =
			`export { ${boundary.exportName} } from '@luke-ui/react/${boundary.entry}';\n`;
	}
	return {
		dependencies: installSpecs,
		devDependencies: {},
		files,
		prepare: [],
		typeChecked: ['all-entries.ts', 'app.tsx'],
	};
}

function allEntriesSource(manifest: Manifest): string {
	const subpaths = Object.entries(manifest.exports)
		.filter(([, target]) => target.endsWith('.js'))
		.map(([subpath]) => subpath.slice(2));
	return [
		...subpaths.map(
			(subpath, index) => `import * as entry${index} from '${manifest.name}/${subpath}';`,
		),
		`export const entries = [${subpaths.map((_, index) => `entry${index}`).join(', ')}];`,
		'',
	].join('\n');
}

const SSR_OUTLET = '<!--ssr-outlet-->';

/** The app the server renders and the browser hydrates. */
const APP = `
import { Blockquote } from '@luke-ui/react/blockquote';
import { Box } from '@luke-ui/react/box';
import { Button, buttonRecipe } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { CheckboxGroup } from '@luke-ui/react/checkbox-group';
import { Form } from '@luke-ui/react/form';
import { createIcon, Icon, iconSizeVars } from '@luke-ui/react/icon';
import { RadioField, RadioGroup } from '@luke-ui/react/radio-group';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { SwitchField } from '@luke-ui/react/switch-field';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { createElement as h, useEffect } from 'react';

const PackedGlyph = createIcon({ path: h('path', { d: 'M4 4h16v16H4z' }) });

/** Calls \`onHydrated\` after the first client commit. The server never runs effects. */
export function App({ onHydrated }) {
	useEffect(() => {
		onHydrated?.();
	}, [onHydrated]);
	return h(
		Box,
		{ display: 'flex', gap: 'space.8' },
		h(Blockquote, null, 'Hello world'),
		h(Icon, { name: 'chevronDown', title: 'Expand' }),
		// A public size scope and a custom icon must size and render across published entrypoints.
		h(
			'span',
			{ 'data-testid': 'icon-size-scope', style: iconSizeVars('small') },
			h(Icon, { name: 'add', title: 'Scoped icon' }),
			h(PackedGlyph, { title: 'Packed glyph' }),
		),
		// Separate published entrypoints must share Form defaults for both fields and actions.
		h(
			Form,
			{ controlSize: 'small', necessityIndicator: 'optional-label' },
			h(TextInputField, { label: 'Name' }),
			h(Button, { 'data-size-classes': buttonRecipe({ size: 'small' }) }, 'Save'),
		),
		h(CheckboxField, { label: 'Example checkbox' }),
		h(
			CheckboxGroup,
			{ errorMessage: 'Choose a subscription option.', label: 'Packed choices', name: 'packedChoices' },
			h(CheckboxField, { label: 'Packed email', value: 'email' }),
			h(CheckboxField, { label: 'Packed updates', value: 'updates' }),
		),
		h(SwitchField, { label: 'Example switch' }),
		h(
			RadioGroup,
			{ defaultValue: 'basic', label: 'Plan', name: 'plan' },
			h(RadioField, { label: 'Basic plan', value: 'basic' }),
			h(RadioField, { label: 'Pro plan', value: 'pro' }),
		),
		h(
			SelectField,
			{ isRequired: true, label: 'Country' },
			h(SelectItem, { id: 'au' }, 'Australia'),
			h(SelectItem, { id: 'nz' }, 'New Zealand'),
		),
		// A solid fill must hand its readable colours to Text across the published entrypoints.
		h(
			Box,
			{ backgroundColor: 'accent.solid', 'data-testid': 'solid-fill' },
			h(Text, { color: 'danger', 'data-testid': 'contextual-text' }, 'Contextual text'),
		),
	);
}
`;

/** The hydration entry. It records recoverable errors, then marks the first client commit. */
const ENTRY_CLIENT = `
import '@luke-ui/react/stylesheet.css';
import '@luke-ui/theme-tactile/stylesheet.css';
import { createElement as h } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { App } from './app.js';

const recoverableErrors = [];
hydrateRoot(
	document.getElementById('root'),
	h(App, {
		onHydrated: () => {
			window.hydration = { recoverableErrors };
		},
	}),
	{ onRecoverableError: (error) => recoverableErrors.push(String(error)) },
);
`;

const ENTRY_SERVER = `
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './app.js';

export function render() {
	return renderToString(h(App));
}
`;

/** The inline script snapshots the server DOM before the deferred module script hydrates it. */
const CLIENT_HTML = `<!doctype html>
<html class="luke-ui-theme-tactile" lang="en">
	<head>
		<meta charset="utf-8" />
		<title>Luke UI consumer</title>
	</head>
	<body>
		<div id="root">${SSR_OUTLET}</div>
		<script>
			window.serverSnapshot = {
				elements: [...document.querySelectorAll('#root *')],
				text: document.getElementById('root').textContent,
			};
		</script>
		<script type="module" src="/src/entry-client.js"></script>
	</body>
</html>
`;

/** Builds every page at the consumer root, then the server entry, with Vite's JS API. */
const BUILD_APP = `
import { readdirSync } from 'node:fs';
import { build } from 'vite';

const pages = readdirSync('.').filter((name) => name.endsWith('.html'));
await build({
	build: { rollupOptions: { input: Object.fromEntries(pages.map((page) => [page.slice(0, -5), page])) } },
	configFile: false,
	logLevel: 'error',
});
await build({
	build: { outDir: 'dist-server', ssr: 'src/entry-server.js' },
	configFile: false,
	logLevel: 'error',
});
`;

/** Renders the app in Node into a copy of the built page, `dist/ssr.html`, and prints the markup. */
const RENDER = `
import { readFileSync, writeFileSync } from 'node:fs';
import { render } from './dist-server/entry-server.js';

const markup = render();
const template = readFileSync('dist/index.html', 'utf8');
if (!template.includes('${SSR_OUTLET}')) throw new Error('The built page has no SSR outlet.');
writeFileSync('dist/ssr.html', template.replace('${SSR_OUTLET}', markup));
process.stdout.write(markup);
`;

/**
 * Builds one entry with Vite, with React and React DOM external, then prints the packages and the
 * `@luke-ui/*` source files that contribute code. It reads each `@luke-ui/*` dist file's own source
 * map to trace bundled code back to `src/`.
 */
const MEASURE_BUNDLE = `
import { readFileSync } from 'node:fs';
import { SourceMap } from 'node:module';
import path from 'node:path';
import { build } from 'vite';

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// The last node_modules segment names the package, including inside a pnpm store path.
const PACKAGE_PATH = /^.*node_modules\\/((?:@[^/]+\\/)?[^/]+)\\/(.+)$/;

/** Decodes source map mappings into the original position of each segment. */
function* originalPositions(mappings) {
	let source = 0;
	let line = 0;
	let column = 0;
	for (const group of mappings.split(';')) {
		for (const segment of group.split(',')) {
			const values = [];
			let value = 0;
			let shift = 0;
			for (const character of segment) {
				const digit = BASE64.indexOf(character);
				value += (digit & 31) << shift;
				if (digit & 32) {
					shift += 5;
					continue;
				}
				values.push(value & 1 ? -(value >>> 1) : value >>> 1);
				value = 0;
				shift = 0;
			}
			if (values.length < 4) continue;
			source += values[1];
			line += values[2];
			column += values[3];
			yield { column, line, source };
		}
	}
}

const distMaps = new Map();
function distMap(file) {
	if (!distMaps.has(file)) {
		try {
			distMaps.set(file, new SourceMap(JSON.parse(readFileSync(\`\${file}.map\`, 'utf8'))));
		} catch {
			distMaps.set(file, undefined);
		}
	}
	return distMaps.get(file);
}

const [entry] = process.argv.slice(2);
const output = await build({
	configFile: false,
	logLevel: 'silent',
	build: {
		minify: false,
		rollupOptions: {
			external: (id) => /^(react|react-dom|scheduler)(\\/|$)/.test(id),
			input: path.resolve(entry),
			preserveEntrySignatures: 'exports-only',
		},
		sourcemap: true,
		write: false,
	},
});

const packages = new Set();
const sources = new Set();
for (const chunk of [output].flat().flatMap((result) => result.output)) {
	if (chunk.type !== 'chunk' || !chunk.map) continue;
	const chunkDir = path.resolve('dist', path.dirname(chunk.fileName));
	for (const position of originalPositions(chunk.map.mappings)) {
		const file = path.resolve(chunkDir, chunk.map.sources[position.source]);
		const match = PACKAGE_PATH.exec(file.replaceAll('\\\\', '/'));
		if (!match) continue;
		const [, name, inner] = match;
		if (!name.startsWith('@luke-ui/')) {
			packages.add(name);
			continue;
		}
		const map = distMap(file);
		// Vanilla Extract output maps to its one \`.css.ts\` source without mappings.
		const original =
			map?.findEntry(position.line, position.column)?.originalSource ??
			(map?.payload.sources.length === 1 ? map.payload.sources[0] : undefined);
		const resolved = original ? path.posix.join(path.posix.dirname(inner), original) : inner;
		// A dependency bundled into dist resolves to its own package.
		const bundled = PACKAGE_PATH.exec(resolved);
		packages.add(bundled ? bundled[1] : name);
		if (!bundled) sources.add(\`\${name}/\${resolved}\`);
	}
}
process.stdout.write(JSON.stringify({ packages: [...packages].sort(), sources: [...sources].sort() }));
`;

/** Representative typed usage. \`all-entries.ts\` covers the rest of the declaration graph. */
const TYPED_APP = `
import type { AspectRatioProps } from '@luke-ui/react/aspect-ratio';
import { Blockquote } from '@luke-ui/react/blockquote';
import type { BleedProps } from '@luke-ui/react/bleed';
import { Box, type BoxProps } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { CheckboxGroup, type CheckboxGroupProps } from '@luke-ui/react/checkbox-group';
import type { ClusterProps } from '@luke-ui/react/cluster';
import { Container, type ContainerProps } from '@luke-ui/react/container';
import { Grid, GridItem, type GridItemProps, type GridProps } from '@luke-ui/react/grid';
import { Heading, type HeadingProps } from '@luke-ui/react/heading';
import { createIcon, type CustomIconProps, iconSizeVars } from '@luke-ui/react/icon';
import type { LockupBodyProps, LockupProps, LockupRailProps } from '@luke-ui/react/lockup';
import { Stack, type StackProps } from '@luke-ui/react/stack';
import { Text, type TextProps } from '@luke-ui/react/text';
import { interactionState } from '@luke-ui/react/utils';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { breakpoints, getThemeClassName, vars } from '@luke-ui/react/theme';
import {
	defineTheme,
	type ThemeFont,
	type ThemeInput,
	ThemeValidationError,
} from '@luke-ui/react/theme/compiler';
import type { entries } from './all-entries.js';

const metrics = {
	ascent: 1984,
	capHeight: 1490,
	descent: -494,
	familyName: 'Inter',
	lineGap: 0,
	unitsPerEm: 2048,
};
const body: ThemeFont = { family: "'Inter', sans-serif", metrics };
const typography = { fonts: { body } };
const theme: ThemeInput = {
	name: 'fixture',
	color: { accent: '#3355ff', surface: { base: '#fafafa' } },
	controlFinish: { light: { resting: 'none' } },
	shadow: { dark: { inset: 'none' } },
	radius: { control: 6 },
	typography,
};
export const css: string = defineTheme(theme);
export const identityClassName: string = getThemeClassName(theme.name);
export const validationIssues: ReadonlyArray<{ message: string; path: string; theme: string }> =
	new ThemeValidationError([]).issues;
export const borderWidths: string[] = [vars.borderWidth.thin, vars.borderWidth.thick];
export const textColor: string = vars.color.foreground.primary;
export const mobileBreakpoint: number = breakpoints.bp640;
export const interactionHoverStyle = interactionState('hover');

export const packedCheckboxChildren = [
	<CheckboxField key="design" label="Design" value="design" />,
	<CheckboxField key="engineering" label="Engineering" value="engineering" />,
];
export const packedCheckboxGroup: CheckboxGroupProps = {
	children: packedCheckboxChildren,
	label: 'Topics',
	value: ['design'],
	onChange: (value) => value.map((item) => item.toUpperCase()),
};
export const packedCheckboxGroupElement = <CheckboxGroup {...packedCheckboxGroup} />;

// The 1.0 token contract: retained paths compile, and removed pre-1.0 paths do not.
export const retainedTokens: Array<string> = [
	vars.color.background.surface.base,
	vars.color.background.surface.subdued,
	vars.color.background.surface.raised,
	vars.color.border.control.rest,
	vars.color.border.control.hover,
	vars.color.border.control.pressed,
	vars.color.border.warning.strong,
	vars.interaction.tint.hover,
	vars.interaction.tint.pressed,
	vars.color.foreground.disabled,
	vars.color.background.skeleton,
	vars.controlFinish.raised,
	vars.shadow.inset,
	vars.shadow.overlay,
	vars.font.body.lineHeight,
	vars.controlSize['32'],
	vars.controlSize['40'],
	vars.radius.full,
	vars.space['16'],
	vars.interaction.disabledOpacity,
];
// @ts-expect-error — shadow is the material family
export const removedDepth = vars.depth;
// @ts-expect-error — dialogs and sheets use the surface radius
export const removedRadiusOverlay = vars.radius.overlay;
// @ts-expect-error — inset is the inset shadow rung
export const removedShadowRecessed = vars.shadow.recessed;
// @ts-expect-error — adaptive subtle states use vars.interaction.tint
export const removedSubtleHover = vars.color.background.neutral.subtle.hover;
// @ts-expect-error — replaced by color.surface.base
export const removedCanvas = vars.color.background.surface.canvas;
// @ts-expect-error — removed surface
export const removedRecessed = vars.color.background.surface.recessed;
// @ts-expect-error — removed surface
export const removedFloating = vars.color.background.surface.floating;
// @ts-expect-error — renamed to controlFinish
export const removedFinish = vars.actionControlFinish;
// @ts-expect-error — icon sizes are private
export const removedIconSize = vars.iconSize;
// @ts-expect-error — control size keys are numeric strings
export const removedControlSizePx32 = vars.controlSize.px32;
// @ts-expect-error — control size keys are numeric strings
export const removedControlSizePx40 = vars.controlSize.px40;
// @ts-expect-error — the minimum target is private
export const removedMinTarget = vars.controlSize.minTarget;
// @ts-expect-error — the Combobox action size is private
export const removedComboboxAction = vars.controlSize.comboboxAction;
// @ts-expect-error — Capsize trims are private
export const removedBaselineTrim = vars.font.body.baselineTrim;
// @ts-expect-error — Capsize trims are private
export const removedCapHeightTrim = vars.font.body.capHeightTrim;
export const removedThemeInputs: Array<ThemeInput> = [
	// @ts-expect-error — shadow is the material family
	{ name: 'old-shadow', color: { accent: '#3355ff' }, depth: {}, typography },
	// @ts-expect-error — inset is the inset shadow rung
	{ name: 'old-rung', color: { accent: '#3355ff' }, shadow: { light: { recessed: 'none' } }, typography },
	// @ts-expect-error — replaced by color.surface.base
	{ name: 'a', color: { accent: '#3355ff', background: '#ffffff' }, typography },
	// @ts-expect-error — radius takes explicit roles only
	{ name: 'b', color: { accent: '#3355ff' }, radius: { base: 4 }, typography },
	// @ts-expect-error — renamed to controlFinish
	{ name: 'c', color: { accent: '#3355ff' }, actionControlFinish: {}, typography },
	// @ts-expect-error — the curated font enum is replaced by typography.fonts
	{ name: 'd', color: { accent: '#3355ff' }, typography: { ...typography, fontFamily: 'inter' } },
	// @ts-expect-error — a fresh theme needs a body font
	{ name: 'e', color: { accent: '#3355ff' }, typography: { fonts: {} } },
	// @ts-expect-error — the body font is never nullable
	{ name: 'f', color: { accent: '#3355ff' }, typography: { fonts: { body: null } } },
];
// A null display font is how an extending theme removes an inherited one.
export const withoutDisplay: ThemeInput = {
	name: 'g',
	color: { accent: '#3355ff' },
	typography: { fonts: { body, display: null } },
};

export const presetContainer = <Container maxInlineSize="container.448">Content</Container>;
export const customWidthBox = <Box style={{ maxInlineSize: '80ch' }}>Content</Box>;
export const containerWidthBox = <Box maxInlineSize="container.672">Content</Box>;

// Constrained utility values: keywords, string zero, tokens, numeric order, responsive objects.
export const supportedUtilityValues: Array<BoxProps> = [
	{ inlineSize: '100%', blockSize: 'auto', minInlineSize: '0', minBlockSize: 'min-content' },
	{ maxInlineSize: 'none', maxBlockSize: 'fit-content' },
	{ maxInlineSize: { initial: '100%', bp768: 'container.672' } },
	{ position: 'absolute', inset: '0', insetBlockEnd: 'space.8', insetInlineStart: 'auto' },
	{ flexBasis: 'content', flexGrow: '1', flexShrink: '0' },
	{ flexBasis: { initial: 'auto', bp640: '0' }, order: { initial: 0, bp640: -1 } },
];
// @ts-expect-error — space tokens are not sizes
export const rejectedSpaceInlineSize: BoxProps['inlineSize'] = 'space.32';
// @ts-expect-error — the historical spacing name is not a size
export const rejectedHistoricalInlineSize: BoxProps['inlineSize'] = 'sp32';
// @ts-expect-error — arbitrary lengths use style or className
export const rejectedLengthInlineSize: BoxProps['inlineSize'] = '42rem';
// @ts-expect-error — container presets are maximum inline sizes only
export const rejectedContainerInlineSize: BoxProps['inlineSize'] = 'container.672';
// @ts-expect-error — arbitrary lengths use style or className
export const rejectedLengthMinBlockSize: BoxProps['minBlockSize'] = '4rem';
// @ts-expect-error — zero is the string "0"
export const rejectedNumericZero: BoxProps['minInlineSize'] = 0;
// @ts-expect-error — maximum sizes use none, not auto
export const rejectedMaxAuto: BoxProps['maxInlineSize'] = 'auto';
// @ts-expect-error — percentages are not inset values
export const rejectedPercentInset: BoxProps['inset'] = '50%';
// @ts-expect-error — order is numeric
export const rejectedTokenOrder: BoxProps['order'] = 'space.32';
// @ts-expect-error — container presets are not flex bases
export const rejectedContainerFlexBasis: BoxProps['flexBasis'] = 'container.672';
// @ts-expect-error — the flex shorthand is removed; use flexGrow, flexShrink, and flexBasis
export const rejectedFlexNumber = <Box flex={1}>Content</Box>;
// @ts-expect-error — the flex shorthand is removed; use flexGrow, flexShrink, and flexBasis
export const rejectedFlexString = <Box flex="1">Content</Box>;
// @ts-expect-error — the flex shorthand is removed; use flexGrow, flexShrink, and flexBasis
export const rejectedFlexAuto = <Box flex="auto">Content</Box>;

// Grid placement lives on GridItem. Box and the layout components do not expose it.
export const supportedGridItems: Array<GridItemProps> = [
	{ area: 'sidebar' },
	{ area: 'space.32' },
	{ column: 'span 2', row: '1 / 3' },
	{ column: '1 / -1', row: 'auto' },
	{ column: '2', row: '2 / span 2' },
	{ area: { initial: 'a', bp768: 'b' }, column: { initial: 'span 1', bp768: 'span 3' } },
	{ row: { initial: 'auto', bp1024: '1 / 3' } },
];
// @ts-expect-error — column takes line placements, not tokens
export const rejectedColumnToken: GridItemProps = { column: 'space.32' };
// @ts-expect-error — row takes line placements, not tokens
export const rejectedRowToken: GridItemProps = { row: 'space.32' };
// @ts-expect-error — named lines use className
export const rejectedNamedLines: GridItemProps = { column: 'content-start / content-end' };
// @ts-expect-error — a span needs a count
export const rejectedBareSpan: GridItemProps = { column: 'span' };
// @ts-expect-error — numbers are not placements, use a string
export const rejectedNumericColumn: GridItemProps = { column: 2 };
// @ts-expect-error — responsive values use the same grammar
export const rejectedResponsiveColumn: GridItemProps = { column: { initial: 'space.32' } };
// @ts-expect-error — a span needs a count
export const rejectedSpanWord: GridItemProps = { column: 'span two' };
// @ts-expect-error — the empty string is not a placement
export const rejectedEmptyRow: GridItemProps = { row: '' };
// @ts-expect-error — three-part placements are not supported
export const rejectedThreePartRow: GridItemProps = { row: '1 / 2 / 3' };
// @ts-expect-error — unknown responsive conditions are rejected
export const rejectedResponsiveKey: GridItemProps = { column: { bp100: 'span 2' } };
// @ts-expect-error — DOM attributes belong on the caller-owned element
export const rejectedRenderRootId: GridItemProps = { id: 'root', renderRoot: () => <section /> };
// @ts-expect-error — only supported structural elements are accepted
export const rejectedGridItemElement: GridItemProps = { elementType: 'button' };
// @ts-expect-error — GridItem does not define tracks
export const rejectedGridItemColumns: GridItemProps = { columns: 2 };
// @ts-expect-error — GridItem is placement only, so Box styling goes through renderRoot
export const rejectedGridItemPadding: GridItemProps = { padding: 'space.16' };
// @ts-expect-error — GridItem is placement only, so Box styling goes through renderRoot
export const rejectedGridItemBackground = <GridItem backgroundColor="surface.base" />;
export const composedGridItems = (
	<Grid areas={['a a', 'b c']} columns={2}>
		<GridItem area="a" renderRoot={(domProps) => <Box {...domProps} padding="space.16" />} />
		<GridItem column="span 2" renderRoot={(domProps) => <Stack {...domProps} gap="space.12" />}>
			Stacked
		</GridItem>
	</Grid>
);
// @ts-expect-error — gridArea moved to GridItem
export const removedBoxGridArea = <Box gridArea="a">Content</Box>;
// @ts-expect-error — gridColumn moved to GridItem
export const removedBoxGridColumn = <Box gridColumn="span 2">Content</Box>;
// @ts-expect-error — gridColumnStart moved to GridItem
export const removedBoxGridColumnStart = <Box gridColumnStart="1">Content</Box>;
// @ts-expect-error — gridColumnEnd moved to GridItem
export const removedBoxGridColumnEnd = <Box gridColumnEnd="3">Content</Box>;
// @ts-expect-error — gridRow moved to GridItem
export const removedBoxGridRow = <Box gridRow="span 2">Content</Box>;
// @ts-expect-error — gridRowStart moved to GridItem
export const removedBoxGridRowStart = <Box gridRowStart="1">Content</Box>;
// @ts-expect-error — gridRowEnd moved to GridItem
export const removedBoxGridRowEnd = <Box gridRowEnd="3">Content</Box>;
type PlacementProp =
	| 'gridArea'
	| 'gridColumn'
	| 'gridColumnEnd'
	| 'gridColumnStart'
	| 'gridRow'
	| 'gridRowEnd'
	| 'gridRowStart';
type PropNames<Props> = Props extends unknown ? keyof Props : never;
type WithoutPlacement<Props> = [Extract<PropNames<Props>, PlacementProp>] extends [never]
	? true
	: Extract<PropNames<Props>, PlacementProp>;
// None of the seven placement props remains on Box or a layout component.
export const boxWithoutPlacement: WithoutPlacement<BoxProps> = true;
export const aspectRatioWithoutPlacement: WithoutPlacement<AspectRatioProps> = true;
export const bleedWithoutPlacement: WithoutPlacement<BleedProps> = true;
export const clusterWithoutPlacement: WithoutPlacement<ClusterProps> = true;
export const containerWithoutPlacement: WithoutPlacement<ContainerProps> = true;
export const gridWithoutPlacement: WithoutPlacement<GridProps> = true;
export const stackWithoutPlacement: WithoutPlacement<StackProps> = true;
export const lockupWithoutPlacement: WithoutPlacement<LockupProps> = true;
export const lockupRailWithoutPlacement: WithoutPlacement<LockupRailProps> = true;
export const lockupBodyWithoutPlacement: WithoutPlacement<LockupBodyProps> = true;

export const fullButton = <Button inlineSize="full">Continue</Button>;
// @ts-expect-error — text actions do not accept inline sizing
export const textButtonWidth = <Button appearance="text" inlineSize="full">Continue</Button>;

// Box values are state-free; warning.solid paints the resting solid fill.
export const retainedBoxValues: Array<BoxProps> = [
	{ backgroundColor: 'surface.base', borderColor: 'control', boxShadow: 'overlay' },
	{ boxShadow: 'inset' },
	{ backgroundColor: 'warning.subtle', borderRadius: 'full', gap: 'space.96' },
	{ backgroundColor: 'warning.solid' },
];
// @ts-expect-error — Box solid values are state-free, so .rest is not an alias
export const removedBoxSolidRest: BoxProps['backgroundColor'] = 'warning.solid.rest';
// @ts-expect-error — solid interaction states are not Box values
export const removedBoxSolidHover: BoxProps['backgroundColor'] = 'warning.solid.hover';
// @ts-expect-error — solid interaction states are not Box values
export const removedBoxSolidPressed: BoxProps['backgroundColor'] = 'warning.solid.pressed';
// @ts-expect-error — subtle fills have no state leaves
export const removedBoxSubtleRest: BoxProps['backgroundColor'] = 'warning.subtle.rest';
// @ts-expect-error — text colours are under color.foreground
export const removedTextNamespace = vars.color.text;
// @ts-expect-error — surfaces are under color.background.surface
export const removedSurfaceNamespace = vars.color.surface;
// @ts-expect-error — controls use the base surface
export const removedFieldToken = vars.color.background.surface.field;
// @ts-expect-error — inset is the inset shadow rung
export const removedBoxShadow: BoxProps['boxShadow'] = 'recessed';
// @ts-expect-error — field is not a Box background value
export const removedBoxField: BoxProps['backgroundColor'] = 'surface.field';
// @ts-expect-error — a theme cannot author an independent field surface
export const removedFieldInput: NonNullable<ThemeInput['color']['surface']> = { field: { light: '#fff' } };
// @ts-expect-error — hover border treatments are derived by control styles, not public tokens
export const removedControlHoverBorder = vars.color.border.controlHover;
// @ts-expect-error — hover border treatments are not Box token values
export const removedBoxControlHoverBorder: BoxProps['borderColor'] = 'controlHover';
// @ts-expect-error — border.control is a group of state leaves, not a string
export const removedControlBorderString: string = vars.color.border.control;
// @ts-expect-error — Box control borders are state-free, so control.hover is not a Box value
export const removedBoxControlHover: BoxProps['borderColor'] = 'control.hover';
// @ts-expect-error — focus is a standalone colour, not a border colour
export const removedBorderFocus = vars.color.border.focus;
// @ts-expect-error — focus is not a Box border colour
export const removedBoxBorderFocus: BoxProps['borderColor'] = 'focus';
// @ts-expect-error — removed with color.surface.canvas
export const removedBoxSurface: BoxProps['backgroundColor'] = 'surface.canvas';
// @ts-expect-error — removed with color.surface.floating
export const removedBoxFloating: BoxProps['backgroundColor'] = 'surface.floating';

// @ts-expect-error — pixel icon size aliases were removed
export const removedIconPxSize = h(Icon, { name: 'add', size: 'px24' });
// @ts-expect-error — numeric icon size aliases were removed
export const removedIconNumericSize = h(Icon, { name: 'add', size: 'size.24' });
// @ts-expect-error — border widths use semantic names
export const removedBoxNumericBorder: BoxProps['borderWidth'] = 'border.1';

// No public entrypoint exports a private structural constant, recipe, helper, or error.
type ExportNames<Entry> = Entry extends unknown ? keyof Entry : never;
type PublicExportName = ExportNames<(typeof entries)[number]>;
type LeakedName = Extract<
	PublicExportName,
	| 'ICON_SIZES'
	| 'DEFAULT_ICON_SIZE'
	| 'CHOICE_SIZES'
	| 'CHECKBOX_GLYPH_SIZE'
	| 'MIN_TARGET_SIZE'
	| 'COMBOBOX_ACTION_SIZE'
	| 'CONTROL_SIZE_VALUES'
	| 'capsizeTrimVarName'
	| 'blockquoteRecipe'
	| 'codeRecipe'
	| 'iconButtonRecipe'
	| 'kbdRecipe'
	| 'linkRecipe'
	| 'proseRecipe'
	| 'textRecipe'
	| 'mergeProps'
	| 'ThemeGenerationError'
>;
export const leakedNames: [LeakedName] extends [never] ? true : LeakedName = true;

const renderRoot: NonNullable<BoxProps['renderRoot']> = (domProps, state) => {
	const emptyState: Record<string, never> = state;
	return <section {...domProps} data-state-keys={Object.keys(emptyState).length} />;
};

const textRenderRoot: NonNullable<TextProps['renderRoot']> = (domProps, state) => {
	const emptyState: Record<string, never> = state;
	return <span {...domProps} data-text-state-keys={Object.keys(emptyState).length} />;
};

// @ts-expect-error — renderRoot owns its element and excludes elementType
export const conflictingRoot: BoxProps = { elementType: 'section', renderRoot };
// @ts-expect-error — renderRoot owns its element and excludes elementType
export const conflictingGridItemRoot: GridItemProps = { elementType: 'section', renderRoot };
// @ts-expect-error — Box exposes no public render state properties
export const invalidRenderState: Parameters<typeof renderRoot>[1] = { isHovered: true };
// @ts-expect-error — Text renderRoot excludes elementType
export const conflictingTextRoot: TextProps = { elementType: 'p', renderRoot: textRenderRoot };
export const headingDefaults: HeadingProps = { level: 1, children: 'Title' };

const DirectionIcon = createIcon<CustomIconProps & { direction: 'down' | 'up' }>({
	path: ({ direction }) => <path d={direction === 'up' ? 'M0 1h1' : 'M0 0h1'} />,
	viewBox: ({ direction }) => (direction === 'up' ? '0 0 16 16' : undefined),
});
export const customIcon = <DirectionIcon direction="up" size="small" title="Up" />;
// @ts-expect-error — custom icons take the Luke UI icon sizes only
export const invalidCustomIconSize = <DirectionIcon direction="up" size="px24" />;
export const iconSizeScope = <div style={iconSizeVars('small')} />;

export function App() {
	return (
		<Box display="flex" gap="space.8">
			<Blockquote>Hello</Blockquote>
			<Box padding="space.16" renderRoot={renderRoot}>Owned root</Box>
			<Heading level={2}>Heading</Heading>
			<Text color="secondary" renderRoot={textRenderRoot}>Owned text</Text>
			<TextInputField label="Name" />
			<Button onPress={() => {}}>Save</Button>
		</Box>
	);
}
export const blockBorderBox: BoxProps = {
	borderBlockStartWidth: { initial: 'thin', bp768: 'thick' },
	borderBlockEndWidth: 'none',
	borderInlineStartWidth: { initial: 'thick', bp768: 'none' },
	borderInlineEndWidth: 'thin',
};
export const blockBorderStack: StackProps = { borderBlockEndWidth: 'thin', borderInlineStartWidth: 'thick' };
// @ts-expect-error — arbitrary widths are not supported
export const invalidBlockBorder: BoxProps = { borderBlockStartWidth: '1px' };
export const scrollContainerBox: BoxProps = {
	overflowY: 'auto',
	overscrollBehavior: { initial: 'auto', bp768: 'contain' },
};
export const plainListBox: BoxProps = { elementType: 'ul', listStyle: 'none' };
export const plainListStack: StackProps = { elementType: 'ul', listStyle: 'none' };
// @ts-expect-error — only none is supported
export const invalidListStyle: BoxProps = { listStyle: 'disc' };

`;
