import { fileURLToPath } from 'node:url';
import { makeIdFiltersToMatchWithQuery } from '@rolldown/pluginutils';
import { vanillaExtractPlugin } from '@vanilla-extract/rollup-plugin';
import react from '@vitejs/plugin-react';
import { transformSync } from 'oxc-transform-react';
import type { Severity } from 'oxc-transform-react';
import { defineConfig } from 'vite-plus';
import type { Plugin } from 'vite-plus';
import packageJson from './package.json' with { type: 'json' };
import { cascadeLayerOrder } from './src/core/styles/layer-names.js';

const recipeEngineSource = fileURLToPath(
	new URL('./src/core/styles/recipe-engine.ts', import.meta.url),
);
const responsiveEngineSource = fileURLToPath(
	new URL('./src/core/styles/responsive-engine.ts', import.meta.url),
);
const workspaceRoot = fileURLToPath(new URL('../../../', import.meta.url));
const stylesheetEntry = fileURLToPath(new URL('./src/core/stylesheet.css.ts', import.meta.url));
const stylesheetExport = './stylesheet.css';
const componentStylesheetPattern = /^styles\/[\w-]+\.css$/;

/**
 * Drops the `@layer name;` statement Vanilla Extract writes per layer and module. Each one creates
 * its layer where it first appears, so a module emitted before the order statement could otherwise
 * reorder the layers.
 */
function stripRedundantEmptyLayerStatements(css: string): string {
	return css.replace(/^@layer [^,{]+;\n/gm, '');
}

/** Any JS or TS module the React Compiler can read, including `.mjs`/`.cts` variants. */
const sourceModule = /\.[cm]?[jt]sx?$/;
/** Vanilla Extract compiles these to plain style declarations before the plugin sees them. */
const vanillaExtractStyles = /\.css\.ts$/;
const dependency = /\/node_modules\//;
const VANILLA_EXTRACT_CSS_PATTERN = /^@vanilla-extract\/css(?:\/|$)/;

function severityLabel(severity: Severity): string {
	return severity;
}

export default defineConfig({
	pack: {
		alias: {
			// Vanilla Extract serializes recipes to `#recipe-engine` and utilities to
			// `#responsive-engine`. Resolve both to source so pack bundles relative runtime chunks.
			'#recipe-engine': recipeEngineSource,
			'#responsive-engine': responsiveEngineSource,
		},
		attw: {
			// Exclude static asset exports. CSS files do not need type definitions.
			excludeEntrypoints: [/\.css$/],
			profile: 'esm-only',
		},
		deps: {
			// Vanilla Extract is build-time only. Keep any stray reference external rather than bundling
			// it, so the packed-consumer harness reports it as an undeclared import.
			neverBundle: [...Object.keys(packageJson.peerDependencies), VANILLA_EXTRACT_CSS_PATTERN],
			onlyBundle: [],
		},
		dts: true,
		entry: {
			'*': ['src/exports/*.ts'],
			'primitives/*': ['src/exports/primitives/*.ts'],
			stylesheet: 'src/core/stylesheet.css.ts',
			'theme/*': ['src/exports/theme/*.ts'],
		},
		exports: {
			customExports: (exports, { chunks }) => {
				const stylesheets = Object.values(chunks)
					.flat()
					.map((chunk) => chunk.fileName)
					.filter((file) => componentStylesheetPattern.test(file))
					.toSorted();
				return {
					...exports,
					[stylesheetExport]: './dist/stylesheet.css',
					...Object.fromEntries(stylesheets.map((file) => [`./${file}`, `./dist/${file}`])),
				};
			},
			// Built for extraction; not consumer subpaths.
			exclude: ['stylesheet'],
		},
		format: ['esm'],
		outputOptions: {
			assetFileNames: '[name][extname]',
		},
		platform: 'neutral',
		plugins: [
			orderedVanillaExtractPlugin(),
			stylesheetReachPlugin(),
			componentStylesheetsPlugin(),
			authoritativeLayerOrderPlugin(),
			reactCompilerPlugin(),
			// @ts-expect-error Vite plugin compatibility
			react({ fastRefresh: true }),
		],
		publint: true,
		sourcemap: true,
	},
});

/**
 * Vanilla Extract, with the stylesheet order taken from `stylesheet.css.ts` alone. The plugin
 * otherwise starts from whichever style module loads first, so the order changes with build timing.
 */
function orderedVanillaExtractPlugin(): ReturnType<typeof vanillaExtractPlugin> {
	const plugin = vanillaExtractPlugin({
		cwd: workspaceRoot,
		extract: { name: 'stylesheet.css', sourcemap: true },
		identifiers: 'short',
	});
	const { buildEnd } = plugin;
	if (typeof buildEnd !== 'function') {
		throw new Error('Expected the Vanilla Extract plugin to extract CSS in a buildEnd function.');
	}
	return {
		...plugin,
		buildEnd(error) {
			const context = new Proxy(this, {
				get(target, key) {
					if (key === 'getModuleIds') return () => [stylesheetEntry].values();
					const value: unknown = Reflect.get(target, key, target);
					return typeof value === 'function' ? value.bind(target) : value;
				},
			});
			return buildEnd.call(context, error);
		},
	};
}

/**
 * Fails the build when `stylesheet.css.ts` does not import a style module's CSS, directly or through
 * another style module. The stylesheet would otherwise ship without it.
 */
function stylesheetReachPlugin(): Plugin {
	return {
		buildEnd() {
			// Vanilla Extract compiles a style module to one import for each file whose CSS it evaluates,
			// including files it reaches indirectly.
			const extractedCss = (id: string) =>
				(this.getModuleInfo(id)?.importedIds ?? []).filter(
					(importedId) => this.getModuleInfo(importedId)?.meta.css,
				);
			const reached = new Set(extractedCss(stylesheetEntry));
			const unreached = new Set(
				[...this.getModuleIds()].flatMap(extractedCss).filter((id) => !reached.has(id)),
			);
			if (unreached.size === 0) return;

			const files = [...unreached].map((id) => `  ${id.replace('.vanilla.css', '')}`);
			this.error(
				`Style modules missing from the stylesheet order:\n${files.join('\n')}\n` +
					'Import each one in src/core/styles/modules.css.ts, after the modules it overrides.',
			);
		},
		name: 'stylesheet-reach',
	};
}

/** Internal style folders, and the family whose stylesheet carries their CSS. */
const stylesheetFamilies: Readonly<Record<string, string>> = {
	overlays: 'combobox',
	'pending-spinner': 'button',
};
const styleModulePath = /\/core\/(?:primitives\/)?([\w-]+)\/(?:.+\/)?([\w-]+)\.css\.ts/;

/** The component stylesheet a style module ships in, such as `button` for `styles/button.css`. */
function stylesheetName(id: string): string {
	const [, folder, file] = styleModulePath.exec(id) ?? [];
	if (folder === undefined) throw new Error(`Cannot name a component stylesheet for ${id}`);
	if (folder === 'styles') return file === 'utilities' ? 'box' : 'global';
	return stylesheetFamilies[folder] ?? folder;
}

/**
 * Emits `styles/<family>.css` for consumers that load only the components they use. Each file is one
 * unbroken slice of `stylesheet.css`, so any set of them loaded in that order cascades exactly as
 * the full stylesheet does. Fails the build when the slices would not add up to it.
 */
function componentStylesheetsPlugin(): Plugin {
	return {
		generateBundle(_options, bundle) {
			const stylesheet = bundle['stylesheet.css'];
			if (stylesheet?.type !== 'asset') return;
			const fullCss = stylesheet.source.toString();

			const modules = (this.getModuleInfo(stylesheetEntry)?.importedIds ?? []).flatMap((id) => {
				const css: unknown = this.getModuleInfo(id)?.meta.css;
				return typeof css === 'string' ? [{ css, name: stylesheetName(id) }] : [];
			});
			if (modules.map(({ css }) => css).join('\n') !== fullCss) {
				this.error('The component stylesheets do not add up to stylesheet.css.');
			}

			const cssByName = new Map<string, Array<string>>();
			let previousName: string | undefined;
			for (const { css, name } of modules) {
				const family = cssByName.get(name);
				if (family !== undefined && name !== previousName) {
					this.error(
						`The style modules of styles/${name}.css are not together. ` +
							'List them next to each other in src/core/styles/modules.css.ts.',
					);
				}
				if (family === undefined) cssByName.set(name, [css]);
				else family.push(css);
				previousName = name;
			}

			for (const [name, css] of cssByName) {
				this.emitFile({
					fileName: `styles/${name}.css`,
					source: withLayerOrder(css.join('\n')),
					type: 'asset',
				});
			}
		},
		name: 'component-stylesheets',
	};
}

/** Starts a stylesheet with the layer order, so the order holds whichever one loads first. */
function withLayerOrder(css: string): string {
	return `${cascadeLayerOrder}\n${stripRedundantEmptyLayerStatements(css)}`;
}

function authoritativeLayerOrderPlugin(): Plugin {
	return {
		generateBundle(_options, bundle) {
			const stylesheet = bundle['stylesheet.css'];
			if (stylesheet?.type !== 'asset') return;

			stylesheet.source = withLayerOrder(stylesheet.source.toString());
		},
		name: 'authoritative-layer-order',
	};
}

function reactCompilerPlugin(): Plugin {
	return {
		name: 'react-compiler',
		transform: {
			filter: {
				id: {
					exclude: makeIdFiltersToMatchWithQuery([vanillaExtractStyles, dependency]),
					include: makeIdFiltersToMatchWithQuery([sourceModule]),
				},
			},
			handler(code, id) {
				// Oxc infers the language from the filename, so a query suffix has to be stripped
				// or parsing fails. Vanilla Extract appends one to the ids it emits.
				const filename = id.split('?')[0] ?? id;

				// Passing `lang` is redundant for the JS output, which is byte-identical without
				// it, but omitting it makes `vp pack` emit hollow `.d.ts` chunks. Keep it set.
				const lang = filename.endsWith('x') ? 'tsx' : 'ts';

				const result = transformSync(filename, code, {
					jsx: 'preserve',
					lang,
					reactCompiler: { target: '19' },
					sourcemap: true,
				});

				if (result.fatal) {
					const errorMessages = result.errors.flatMap((error) => {
						if (severityLabel(error.severity) !== 'Error') return [];

						return [error.codeframe ?? error.message];
					});
					throw new Error(`Failed to compile ${filename}:\n\n${errorMessages.join('\n\n')}`);
				}

				for (const error of result.errors) {
					if (severityLabel(error.severity) === 'Advice') continue;
					this.warn(`${filename}: ${error.codeframe ?? error.message}`);
				}

				return { code: result.code, map: result.map };
			},
		},
	};
}
