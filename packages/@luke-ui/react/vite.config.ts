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
const assetExports = ['./stylesheet.css'];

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
			excludeEntrypoints: assetExports,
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
			customExports: Object.fromEntries(
				assetExports.map((path) => [path, `./dist/${path.slice(2)}`]),
			),
			// Built for extraction; not consumer subpaths.
			exclude: ['stylesheet'],
		},
		format: ['esm'],
		outputOptions: {
			assetFileNames: '[name][extname]',
		},
		platform: 'neutral',
		plugins: [
			vanillaExtractPlugin({
				cwd: workspaceRoot,
				extract: { name: 'stylesheet.css', sourcemap: true },
				identifiers: 'short',
			}),
			stylesheetReachPlugin(),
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
 * Fails the build when `stylesheet.css.ts` does not import a style module's CSS, directly or through
 * another style module. Vanilla Extract also ships the CSS of a module that only a component imports,
 * but its position then depends on the order of the component entrypoints, not on `modules.css.ts`.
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

function authoritativeLayerOrderPlugin(): Plugin {
	return {
		generateBundle(_options, bundle) {
			const stylesheet = bundle['stylesheet.css'];
			if (stylesheet?.type !== 'asset') return;

			const vanillaCss = stripRedundantEmptyLayerStatements(stylesheet.source.toString());
			stylesheet.source = `${cascadeLayerOrder}\n${vanillaCss}`;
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
