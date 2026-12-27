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
const stylesheetExport = './stylesheet.css';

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
			excludeEntrypoints: [/\.css$/],
			profile: 'esm-only',
		},
		deps: {
			// Vanilla Extract is build-time only. Keep any stray reference external rather than bundling
			// it, so the packed-consumer harness reports it as an undeclared import.
			neverBundle: [
				'node:fs',
				...Object.keys(packageJson.peerDependencies),
				VANILLA_EXTRACT_CSS_PATTERN,
			],
			onlyBundle: [],
		},
		dts: true,
		entry: {
			'*': ['src/exports/*.ts'],
			'primitives/*': ['src/exports/primitives/*.ts'],
			'luke-ui-css': 'src/luke-ui-css.ts',
			stylesheet: 'src/core/stylesheet.css.ts',
			'theme/*': ['src/exports/theme/*.ts'],
		},
		exports: {
			bin: { 'luke-ui-css': './src/luke-ui-css.ts' },
			customExports: (exports) => ({ ...exports, [stylesheetExport]: './dist/stylesheet.css' }),
			exclude: ['stylesheet', 'luke-ui-css'],
		},
		format: ['esm'],
		outputOptions: {
			assetFileNames: '[name][extname]',
		},
		platform: 'neutral',
		plugins: [
			stylesheetsPlugin(),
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
function stylesheetsPlugin(): Plugin {
	return {
		name: 'luke-ui-stylesheets',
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
					styles.set(fileName, css);
					return '';
				},
			});
			return { code, map: { mappings: '' }, meta: { styles } };
		},
		generateBundle(_options, bundle) {
			const stylesOf = (id: string) => this.getModuleInfo(id)?.meta.styles as Styles | undefined;
			const styles = stylesOf(stylesheetEntry);
			if (!styles?.size) this.error('No CSS extracted from stylesheet.css.ts.');
			for (const id of this.getModuleIds()) {
				for (const file of stylesOf(id)?.keys() ?? []) {
					if (styles.has(file)) continue;
					this.error(
						`Import ${file} in src/core/styles/modules.css.ts after the modules it overrides.`,
					);
				}
			}

			// Index ranges in the shipped CSS so the command never needs a second copy of it.
			const css = new Bundle({ intro: cascadeLayerOrder + '\n' });
			const offsets = [0];
			const indices = new Map<string, number>();
			for (const [filename, source] of styles) {
				const content = stripRedundantEmptyLayerStatements(source);
				if (!content) continue;

				indices.set(filename, offsets.length);
				offsets.push(css.length());
				css.addSource({ filename, content: new MagicString(content) });
			}
			const entries: Record<string, Array<number>> = {};
			for (const chunk of Object.values(bundle)) {
				if (
					chunk.type !== 'chunk' ||
					!chunk.isEntry ||
					!chunk.fileName.endsWith('.js') ||
					!chunk.facadeModuleId?.includes('/src/exports/')
				) {
					continue;
				}
				const required = new Set<number>();
				const modules = new Set([chunk.facadeModuleId]);
				for (const id of modules) {
					const info = this.getModuleInfo(id);
					if (!info) continue;
					for (const importedId of info.importedIds) modules.add(importedId);
					for (const importedId of info.dynamicallyImportedIds) modules.add(importedId);
					for (const file of stylesOf(id)?.keys() ?? []) {
						const index = indices.get(file);
						if (index !== undefined) required.add(index);
					}
				}
				entries[chunk.name] = [...required].toSorted((a, b) => a - b);
			}
			this.emitFile({ type: 'asset', fileName: 'stylesheet.css', source: css.toString() });
			this.emitFile({
				type: 'asset',
				fileName: 'stylesheet.css.map',
				source: css.generateMap({ file: 'stylesheet.css', includeContent: true }).toString(),
			});
			// The layer order and styles imported only by the stylesheet apply to every selection.
			const referenced = new Set(Object.values(entries).flat());
			const common = [...offsets.keys()].filter((index) => !referenced.has(index));
			this.emitFile({
				type: 'asset',
				fileName: 'stylesheet.json',
				source: JSON.stringify({ common, entries, offsets }),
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
