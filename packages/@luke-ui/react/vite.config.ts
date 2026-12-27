import { fileURLToPath } from 'node:url';
import { makeIdFiltersToMatchWithQuery } from '@rolldown/pluginutils';
import { compile, processVanillaFile } from '@vanilla-extract/integration';
import react from '@vitejs/plugin-react';
import { Bundle, MagicString } from 'magic-string';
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
	return css.replace(/^@layer [^,{]+;(?:\n|$)/gm, '');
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
			stylesheetPlugin(),
			reactCompilerPlugin(),
			// @ts-expect-error Vite plugin compatibility
			react({ fastRefresh: true }),
		],
		publint: true,
		sourcemap: true,
	},
});

type Styles = Map<string, string>;

/** Collect CSS during extraction so the stylesheet entry alone determines source order. */
function stylesheetPlugin(): Plugin {
	return {
		name: 'luke-ui-stylesheet',
		async transform(_code, id) {
			if (!vanillaExtractStyles.test(id)) return;
			const options = { cwd: workspaceRoot, filePath: id, identOption: 'short' } as const;
			const { source, watchFiles } = await compile(options);
			for (const file of watchFiles) this.addWatchFile(file);
			const styles: Styles = new Map();
			const code = await processVanillaFile({
				...options,
				source,
				serializeVirtualCssPath({ fileName, source: css }) {
					// Keep CSS on the module for extraction. No CSS imports reach the runtime.
					styles.set(fileName, css);
					return '';
				},
			});
			return { code, map: { mappings: '' }, meta: { styles } };
		},
		buildEnd(error) {
			if (error) return;
			const stylesOf = (id: string) => this.getModuleInfo(id)?.meta.styles as Styles | undefined;
			const styles = stylesOf(stylesheetEntry);
			if (!styles?.size) this.error('No CSS extracted from stylesheet.css.ts.');
			const missing = new Set<string>();
			for (const id of this.getModuleIds()) {
				for (const file of stylesOf(id)?.keys() ?? []) {
					if (!styles.has(file)) missing.add(file.replace('.vanilla.css', ''));
				}
			}
			if (missing.size > 0) {
				this.error(
					`Style modules missing from the stylesheet order:\n  ${[...missing].toSorted().join('\n  ')}\n` +
						'Import each one in src/core/styles/modules.css.ts, after the modules it overrides.',
				);
			}

			const css = new Bundle({ intro: cascadeLayerOrder + '\n' });
			for (const [filename, source] of styles) {
				const content = stripRedundantEmptyLayerStatements(source);
				if (content) css.addSource({ filename, content: new MagicString(content) });
			}
			this.emitFile({ type: 'asset', fileName: 'stylesheet.css', source: css.toString() });
			this.emitFile({
				type: 'asset',
				fileName: 'stylesheet.css.map',
				source: css.generateMap({ file: 'stylesheet.css', includeContent: true }).toString(),
			});
		},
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
