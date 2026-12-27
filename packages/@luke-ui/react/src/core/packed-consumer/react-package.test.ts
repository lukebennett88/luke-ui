import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { transform } from 'lightningcss';
import { chromium } from 'playwright';
import type { Browser } from 'playwright';
import { describe, expect, inject, test } from 'vite-plus/test';
import { cascadeLayerOrder } from '../styles/layer-names.js';
import {
	MINIMUM_TYPESCRIPT,
	builtAssets,
	importedPackages,
	installedVersion,
	measureBundle,
	npm,
	packageContentProblems,
	repoRoot,
	run,
	serveBuild,
	themeGenerationIn,
	tryRun,
} from './environment.js';
import type { Manifest } from './environment.js';
import { boundaryEntry, bundleBoundaries } from './react-fixture.js';

const { consumers, react } = inject('packedConsumer');

const WORKSPACE_PROTOCOL_PATTERN = /^(?:catalog|file|link|portal|workspace):/;
const ASSET_EXPORT_PATTERN = /\.(?:css|svg)$/;
const CUSTOM_PROPERTY_PATTERN = /--luke-[a-z-]+:/;
const ICON_MASK_PATTERN = /^url\("data:image\/svg\+xml,/;
const ICON_RULE_PATTERN =
	/\[data-icon=["']?chevronDown["']?\]\{[^}]*mask-image:url\(["']?data:image\/svg\+xml,/;
const WHITESPACE_PATTERN = /\s+/g;
/** Every cascade layer the shared stylesheet uses, in precedence order. */
const LAYER_ORDER = ['base', 'luke-ui', 'luke-ui.reset', 'luke-ui.recipes', 'luke-ui.utilities'];
const MODULE_SCRIPT_PATTERN = /<script type="module"[^>]+src="\/assets\/[^"]+\.js"/;
/** Styling authoring: the Vanilla Extract authoring API, and the Luke UI authoring modules. */
const STYLING_AUTHORING_PACKAGES = new Set(['@vanilla-extract/css']);
const STYLING_AUTHORING_SOURCE_PATTERN =
	/^@luke-ui\/react\/src\/core\/styles\/(?:define-responsive-property|recipe)\.ts$/;
const LUKE_SOURCE_PATTERN = /^@luke-ui\/react\/src\//;
const GENERATED_CONTRACT_PATTERN = /^@luke-ui\/react\/dist\/contract\.css-[\w-]+\.js$/;

describe('the packed @luke-ui/react', () => {
	test('contains only published files and every export target', () => {
		expect(packageContentProblems(react)).toEqual({ missingTargets: [], unpublished: [] });
	});

	test('declares only installable dependency ranges', () => {
		const { manifest } = react;
		const ranges = { ...manifest.dependencies, ...manifest.peerDependencies };

		expect(
			Object.entries(ranges).filter(([, range]) => WORKSPACE_PROTOCOL_PATTERN.test(range)),
		).toEqual([]);
		expect(
			Object.keys(manifest.dependencies ?? {}).filter((name) => name.startsWith('@luke-ui/')),
		).toEqual([]);
	});

	test('imports exactly the packages it declares from its exports', () => {
		const { manifest } = react;
		const declared = [
			...Object.keys(manifest.dependencies ?? {}),
			...Object.keys(manifest.peerDependencies),
		].toSorted();
		const imported = [...importedPackages(react)].toSorted();

		expect({ undeclared: imported.filter((name) => !declared.includes(name)) }).toEqual({
			undeclared: [],
		});
		// React Aria Components renders through React DOM, so the peer keeps the application's copy.
		const peersWithoutImports = new Set(['react-dom']);
		expect({
			unused: declared.filter((name) => !imported.includes(name) && !peersWithoutImports.has(name)),
		}).toEqual({ unused: [] });
	});
});

for (const consumer of consumers) {
	describe(`consumer with ${consumer.label}`, () => {
		const { dir, peers } = consumer;

		test('installs the package without workspace links', () => {
			expect(path.relative(repoRoot, dir).startsWith('..')).toBe(true);

			const scopeDir = path.join(dir, 'node_modules', '@luke-ui');
			for (const name of readdirSync(scopeDir)) {
				const installed = path.join(scopeDir, name);
				expect({ name, symlink: lstatSync(installed).isSymbolicLink() }).toEqual({
					name,
					symlink: false,
				});
				expect(realpathSync(installed).startsWith(realpathSync(dir))).toBe(true);
			}

			expect(installedVersion(dir, '@luke-ui/react')).toBe(react.manifest.version);
		});

		test.runIf(consumer.isLowest)('installs the lowest version each peer range allows', () => {
			const installed = Object.fromEntries(
				Object.keys(peers).map((name) => [name, installedVersion(dir, name)]),
			);
			expect(installed).toEqual(peers);
		});

		// Luke UI layers over React and React Aria, so what it alone adds to an install stays smaller
		// than its peers. A large data or tooling package in `dependencies` breaks that.
		test('adds less to an install than its peers do', () => {
			const peerSelector = Object.keys(peers)
				.flatMap((name) => [`#${name}`, `#${name} *`])
				.join(', ');
			const peerLocations = new Set(queryLocations(dir, peerSelector));
			const ownLocations = new Set(
				queryLocations(dir, '#@luke-ui/react, #@luke-ui/react *').filter(
					(location) => !peerLocations.has(location),
				),
			);
			const ownSizes = sizesOf(dir, ownLocations);
			const largest = [...ownSizes]
				.toSorted(([, a], [, b]) => b - a)
				.slice(0, 5)
				.map(([location]) => location);

			expect(totalSize(ownSizes), `Largest own packages: ${largest.join(', ')}`).toBeLessThan(
				totalSize(sizesOf(dir, peerLocations)),
			);
		});

		test('resolves one copy of each peer dependency', () => {
			const selector = Object.keys(peers)
				.map((name) => `#${name}`)
				.join(', ');
			const nodes = JSON.parse(npm(['query', selector], dir)) as Array<{
				location: string;
				name: string;
			}>;
			const locations: Record<string, Array<string>> = {};
			for (const node of nodes) (locations[node.name] ??= []).push(node.location);

			expect(locations).toEqual(
				Object.fromEntries(
					Object.keys(peers).map((name) => [name, [`node_modules/${name}`]] as const),
				),
			);
		});

		test(
			'renders on the server and hydrates in Chromium without errors',
			{ timeout: 120_000 },
			async () => {
				const markup = run('node', ['render.mjs'], dir);
				expect(markup).toContain('<blockquote');
				expect(markup).toContain('Hello world');
				expect(markup).toContain('data-icon="chevronDown"');
				expect(markup).toContain('aria-label="Expand"');
				expect(markup).toContain('<title>Packed glyph</title>');
				expect(markup).toContain('--luke-icon-size:1.25rem');
				expect(markup).toContain('<button');
				expect(markup).toContain('<input');
				expect(markup).toContain('role="switch"');
				expect(markup).toContain('role="radiogroup"');
				expect(markup).toContain('type="radio"');
				expect(markup).toContain('name="plan"');
				expect(markup).toContain('(required)');
				// Form necessity context must cross published entrypoints so the marker is SSR'd.
				expect(markup).toContain('(optional)');
				expect(markup).toContain('Contextual text');
				expect(markup.split('Choose a subscription option.')).toHaveLength(2);

				const server = await serveBuild(dir);
				const browser = await chromium.launch();
				try {
					const page = await browser.newPage();
					const consoleErrors: Array<string> = [];
					page.on('console', (message) => {
						if (message.type() === 'error') consoleErrors.push(message.text());
					});
					page.on('pageerror', (error) => consoleErrors.push(String(error)));

					const ssrPage = await browser.newPage({ javaScriptEnabled: false });
					await ssrPage.goto(`${server.url}ssr.html`);
					const group = ssrPage.getByRole('group', { name: 'Packed choices' });
					const email = group.getByRole('checkbox', { name: 'Packed email' });
					expect(await email.getAttribute('aria-invalid')).toBe('true');
					const ssrIcon = ssrPage.locator('[data-icon="chevronDown"]').first();
					expect(await ssrIcon.evaluate((element) => getComputedStyle(element).maskImage)).toMatch(
						ICON_MASK_PATTERN,
					);
					await ssrPage.emulateMedia({ media: 'print' });
					expect(await ssrIcon.evaluate((element) => getComputedStyle(element).maskImage)).toMatch(
						ICON_MASK_PATTERN,
					);
					expect(
						await ssrIcon.evaluate((element) => getComputedStyle(element).printColorAdjust),
					).toBe('exact');
					await ssrPage.close();

					await page.goto(`${server.url}ssr.html`);
					await page.waitForFunction(
						() => (window as Window & HydrationGlobals).hydration !== undefined,
					);
					const result = await page.evaluate(() => {
						const { hydration, serverSnapshot } = window as Window & HydrationGlobals;
						const root = document.getElementById('root');
						const elements = [...(root?.querySelectorAll('*') ?? [])];
						const serverElements = serverSnapshot?.elements ?? [];
						const selectNameIds =
							root
								?.querySelector('[aria-haspopup="listbox"]')
								?.getAttribute('aria-labelledby')
								?.split(' ') ?? [];
						return {
							inheritedActionClasses: root?.querySelector('[data-size-classes]')?.className,
							expectedActionClasses: root
								?.querySelector('[data-size-classes]')
								?.getAttribute('data-size-classes'),
							controls: {
								buttons: root?.querySelectorAll('button').length,
								inputs: root?.querySelectorAll('input').length,
							},
							inputLabels: [...(root?.querySelectorAll('input') ?? [])].map(
								(input) => input.labels?.[0]?.textContent ?? null,
							),
							keptServerElements:
								elements.length === serverElements.length &&
								elements.every((element, index) => element === serverElements[index]),
							recoverableErrors: hydration?.recoverableErrors,
							selectName: {
								ids: selectNameIds,
								text: selectNameIds.map((id) => document.getElementById(id)?.textContent ?? null),
								unresolved: selectNameIds.filter((id) => document.getElementById(id) == null),
							},
							contextualColors: (() => {
								const fill = root?.querySelector('[data-testid="solid-fill"]');
								const text = root?.querySelector('[data-testid="contextual-text"]');
								if (fill == null || text == null) return null;
								const probe = fill.appendChild(document.createElement('span'));
								probe.style.backgroundColor = 'var(--luke-color-background-accent-solid-rest)';
								probe.style.color = 'var(--luke-color-foreground-accent-on-solid)';
								const expected = getComputedStyle(probe);
								const colors = {
									expectedBackground: expected.backgroundColor,
									expectedText: expected.color,
									fillBackground: getComputedStyle(fill).backgroundColor,
									text: getComputedStyle(text).color,
								};
								probe.style.color = 'var(--luke-color-foreground-danger-rest)';
								const dangerHue = getComputedStyle(probe).color;
								probe.remove();
								return { ...colors, dangerHue };
							})(),
							// The shared stylesheet alone paints a built-in icon.
							iconMaskImage: (() => {
								const icon = root?.querySelector('[data-icon="chevronDown"]');
								return icon == null ? null : getComputedStyle(icon).maskImage;
							})(),
							scopedSizes: [
								...(root?.querySelector('[data-testid="icon-size-scope"]')?.children ?? []),
							].map((icon) => getComputedStyle(icon).inlineSize),
							textAfterHydration: root?.textContent,
							serverText: serverSnapshot?.text,
						};
					});

					expect(result.recoverableErrors).toEqual([]);
					expect(consoleErrors).toEqual([]);
					expect(result.controls).toEqual({ buttons: 2, inputs: 7 });
					expect(result.iconMaskImage).toMatch(ICON_MASK_PATTERN);
					expect(result.scopedSizes).toEqual(['20px', '20px']);
					expect(result.expectedActionClasses).toBeTruthy();
					expect(result.inheritedActionClasses).toBe(result.expectedActionClasses);
					// React Aria effects adjust attributes after hydration, so compare nodes, not markup.
					// Every server element must survive in place: none replaced, added, or removed.
					expect(result.keptServerElements).toBe(true);
					expect(result.textAfterHydration).toBe(result.serverText);
					// The theme package and the React stylesheet pair a solid fill with its text after
					// hydration: a danger Text reads the fill's on-solid colour, not the danger hue.
					expect(result.contextualColors?.text).not.toBe(result.contextualColors?.dangerHue);
					expect(result.contextualColors?.fillBackground).toBe(
						result.contextualColors?.expectedBackground,
					);
					expect(result.contextualColors?.text).toBe(result.contextualColors?.expectedText);
					// Each label resolves through server-generated ids, so it proves those ids hydrated intact.
					// Normalise whitespace: the optional marker joins the label with a non-breaking space.
					expect(
						result.inputLabels.map((label) => {
							return label?.replaceAll(WHITESPACE_PATTERN, ' ').trim();
						}),
					).toEqual([
						'Name (optional)',
						'Example checkbox',
						'Packed email',
						'Packed updates',
						'Example switch',
						'Basic plan',
						'Pro plan',
					]);
					// The Select's required cue is hidden text the trigger references by a server-generated id.
					expect(result.serverText).toContain('(required)');
					expect(result.serverText).toContain('(optional)');
					expect(result.selectName.unresolved).toEqual([]);
					expect(result.selectName.text).toContain('(required)');

					// Clicking the label text proves hydration attached each field's handlers.
					await page.getByText('Example checkbox').click();
					expect(await page.getByRole('checkbox', { name: 'Example checkbox' }).isChecked()).toBe(
						true,
					);
					await page.getByText('Packed updates').click();
					expect(await page.getByRole('checkbox', { name: 'Packed updates' }).isChecked()).toBe(
						true,
					);
					await page.getByText('Example switch').click();
					expect(await page.getByRole('switch', { name: 'Example switch' }).isChecked()).toBe(true);
					await page.getByText('Pro plan').click();
					expect(await page.getByRole('radio', { name: 'Pro plan' }).isChecked()).toBe(true);
				} finally {
					await browser.close();
					await server.close();
				}
			},
		);

		test(
			'luke-ui-css preserves computed styles in normal and forced colours',
			{ timeout: 60_000 },
			async () => {
				run('node', ['render.mjs'], dir);
				const server = await serveBuild(dir);
				const browser = await chromium.launch();
				try {
					const [full, fullForced, component, componentForced] = await Promise.all([
						computedStyles(browser, `${server.url}ssr.html`, 'none'),
						computedStyles(browser, `${server.url}ssr.html`, 'active'),
						computedStyles(browser, `${server.url}ssr-component-styles.html`, 'none'),
						computedStyles(browser, `${server.url}ssr-component-styles.html`, 'active'),
					]);
					expect(component).toEqual(full);
					expect(componentForced).toEqual(fullForced);
				} finally {
					await browser.close();
					await server.close();
				}
			},
		);

		test('luke-ui-css includes shared styles once in cascade order and omits unrelated rules', () => {
			const command = 'node_modules/.bin/luke-ui-css';
			const small = run(command, ['button', 'text'], dir);
			expect(run(command, ['text', 'button', 'text'], dir)).toBe(small);
			expect(small.startsWith(cascadeLayerOrder)).toBe(true);
			expect(small).not.toContain('data-icon="chevronDown"');
			const rejected = tryRun(command, ['buton', 'text', 'txt'], dir);
			expect(rejected).toMatch(
				/^Unknown @luke-ui\/react entrypoints: buton, txt\nAvailable: .*\bbutton\b/,
			);
			expect(rejected).not.toContain('    at ');
			const require = createRequire(path.join(dir, 'package.json'));
			const full = readFileSync(require.resolve('@luke-ui/react/stylesheet.css'), 'utf8');
			const names = Object.keys(react.manifest.exports)
				.filter((key) => react.manifest.exports[key]?.endsWith('.js'))
				.map((key) => key.slice(2));
			expect(run(command, names, dir)).toBe(full);
		});

		test('resolves the stylesheet through package exports', () => {
			const require = createRequire(path.join(dir, 'package.json'));
			const assetExports = Object.keys(react.manifest.exports).filter((subpath) =>
				ASSET_EXPORT_PATTERN.test(subpath),
			);
			expect(assetExports).toEqual(['./stylesheet.css']);

			const assets = assetExports.map((subpath) => {
				const resolved = realpathSync(require.resolve(`@luke-ui/react/${subpath.slice(2)}`));
				return {
					installed: resolved.startsWith(realpathSync(dir)),
					subpath,
					valid: readFileSync(resolved, 'utf8').startsWith(cascadeLayerOrder),
				};
			});
			expect(assets.filter((asset) => !asset.installed || !asset.valid)).toEqual([]);
		});

		test('builds a client bundle with Vite', () => {
			const assets = builtAssets(dir);
			const css = assets.read('.css');
			// Minifiers may rewrite the leading `@layer` statements when first appearance gives the same
			// order, so compare the order the layers take effect in.
			expect(layerOrder(css)).toEqual(LAYER_ORDER);
			expect(css).toMatch(CUSTOM_PROPERTY_PATTERN);

			// Built-in icons ship inside the stylesheet, so the build emits no separate icon asset.
			expect(css).toMatch(ICON_RULE_PATTERN);
			expect(assets.names.filter((name) => name.endsWith('.svg'))).toEqual([]);

			const html = readFileSync(path.join(dir, 'dist', 'index.html'), 'utf8');
			expect(html).toMatch(MODULE_SCRIPT_PATTERN);
		});

		test(
			`type-checks every public entrypoint with ${consumer.isLowest ? `TypeScript ${MINIMUM_TYPESCRIPT}` : 'the workspace TypeScript'}`,
			{ timeout: 120_000 },
			() => {
				expect(installedVersion(dir, 'typescript')).toBe(consumer.typescript);

				for (const resolution of ['bundler', 'nodenext']) {
					const tsc = path.join('node_modules', '.bin', 'tsc');
					expect({
						resolution,
						output: tryRun(tsc, ['-p', `tsconfig.${resolution}.json`], dir),
					}).toEqual({ resolution, output: '' });
				}
			},
		);

		test('a Form-only import does not retain field styling', { timeout: 60_000 }, () => {
			const entry = boundaryEntry({ composes: [], entry: 'form', exportName: 'Form' });
			const bundle = measureBundle(dir, entry);

			expect(bundle.sources).toContain('@luke-ui/react/src/core/form/form.tsx');
			expect(bundle.sources).not.toContain(
				'@luke-ui/react/src/core/primitives/field/recipe.css.ts',
			);
		});

		for (const boundary of bundleBoundaries) {
			test(`keeps a ${boundary.exportName} import to its own code`, { timeout: 60_000 }, () => {
				const bundle = measureBundle(dir, boundaryEntry(boundary));
				const related = new Set([boundary.entry, ...boundary.composes]);
				const unrelatedComponents = componentFiles(react.manifest).filter(
					([entry, file]) => !related.has(entry) && bundle.sources.includes(file),
				);

				// Vanilla Extract's generated contract has an empty source map.
				const sourcesResolved =
					boundary.exportName === 'vars'
						? bundle.sources.length === 1 &&
							bundle.sources.every((source) => GENERATED_CONTRACT_PATTERN.test(source))
						: bundle.sources.some((source) => LUKE_SOURCE_PATTERN.test(source));
				expect(sourcesResolved).toBe(true);
				expect({
					stylingAuthoring: [
						...bundle.packages.filter((name) => STYLING_AUTHORING_PACKAGES.has(name)),
						...bundle.sources.filter((source) => STYLING_AUTHORING_SOURCE_PATTERN.test(source)),
					],
					themeGeneration: themeGenerationIn(bundle, consumer),
					unrelatedComponents: unrelatedComponents.map(([, file]) => file),
				}).toEqual({ stylingAuthoring: [], themeGeneration: [], unrelatedComponents: [] });
			});
		}
	});
}

/**
 * Every standard computed property of each element in the rendered app, once transitions settle.
 * Custom properties are left out, because a component stylesheet registers its own private ones.
 */
async function computedStyles(
	browser: Browser,
	url: string,
	forcedColors: 'active' | 'none',
): Promise<Array<Record<string, string>>> {
	const page = await browser.newPage({
		forcedColors,
		javaScriptEnabled: false,
		reducedMotion: 'reduce',
	});
	await page.goto(url);
	return page.evaluate(() => {
		for (const animation of document.getAnimations()) {
			if (animation instanceof CSSTransition) animation.finish();
		}
		return [...document.querySelectorAll('html, body, #root *')].map((element) => {
			const style = getComputedStyle(element);
			return Object.fromEntries(
				[...style]
					.filter((property) => !property.startsWith('--'))
					.map((property) => [property, style.getPropertyValue(property)]),
			);
		});
	});
}

/** Each JS entrypoint paired with the source file its component would live in. */
function componentFiles(manifest: Manifest): Array<[entry: string, file: string]> {
	return Object.entries(manifest.exports).flatMap(([subpath, target]) => {
		if (!target.endsWith('.js')) return [];
		const entry = subpath.slice(2);
		return [[entry, `${manifest.name}/src/core/${entry}/${path.posix.basename(entry)}.tsx`]];
	});
}

function queryLocations(consumerDir: string, selector: string): Array<string> {
	return (JSON.parse(npm(['query', selector], consumerDir)) as Array<{ location: string }>).map(
		(node) => node.location,
	);
}

function sizesOf(consumerDir: string, locations: Iterable<string>): Map<string, number> {
	const sizes = new Map<string, number>();
	for (const location of locations) {
		sizes.set(location, directorySize(path.join(consumerDir, location)));
	}
	return sizes;
}

function totalSize(sizes: Map<string, number>): number {
	let total = 0;
	for (const size of sizes.values()) total += size;
	return total;
}

function directorySize(directory: string): number {
	let total = 0;
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const entryPath = path.join(directory, entry.name);
		if (entry.isDirectory()) total += directorySize(entryPath);
		else if (entry.isFile()) total += lstatSync(entryPath).size;
	}
	return total;
}

/** A Lightning CSS rule, reduced to the fields the layer walk reads. */
interface LayerWalkRule {
	type: string;
	value: { name?: Array<string>; names?: Array<Array<string>>; rules?: Array<LayerWalkRule> };
}

/**
 * Cascade layers by full name, in the order the stylesheet first creates them, which is their
 * precedence order among siblings.
 */
function layerOrder(css: string): Array<string> {
	const order: Array<string> = [];
	function add(parent: Array<string>, name: Array<string>) {
		const fullName = [...parent, ...name].join('.');
		if (!order.includes(fullName)) order.push(fullName);
	}
	function walk(rules: Array<LayerWalkRule>, parent: Array<string>) {
		for (const rule of rules) {
			if (rule.type === 'layer-statement') {
				for (const name of rule.value.names ?? []) add(parent, name);
				continue;
			}
			const nested = rule.value.rules ?? [];
			if (rule.type === 'layer-block' && rule.value.name) {
				add(parent, rule.value.name);
				walk(nested, [...parent, ...rule.value.name]);
				continue;
			}
			if (rule.type === 'media' || rule.type === 'supports' || rule.type === 'container') {
				walk(nested, parent);
			}
		}
	}
	transform({
		code: Buffer.from(css),
		filename: 'consumer.css',
		visitor: {
			StyleSheetExit(sheet) {
				walk(structuredClone(sheet).rules as Array<LayerWalkRule>, []);
			},
		},
	});
	return order;
}

/** Globals the consumer page sets: the server DOM snapshot, then the hydration result. */
interface HydrationGlobals {
	hydration?: { recoverableErrors: Array<string> };
	serverSnapshot?: { elements: Array<Element>; text: string | null };
}
