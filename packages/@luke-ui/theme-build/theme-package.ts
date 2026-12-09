/**
 * The build Paper and Tactile share. Each theme package's `vite.config.ts` uses it as is, so the two
 * packages build, and publish, the same way.
 *
 * It bundles `src/index.ts` and `src/input.ts` as separate entries, which share only the theme's
 * name. The input imports its font metrics from `@capsizecss/metrics`, and the build inlines them,
 * so consumers never install Capsize. Each theme names its own fonts: the build copies the theme's
 * `fonts.css`, the woff2 files it declares, and their licences from the pinned Fontsource packages
 * the theme lists as dev dependencies, so the build never downloads a font. It then compiles
 * `stylesheet.css` from the built `dist/input.js`, the JavaScript consumers install.
 */

import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type * as ThemeCompiler from '@luke-ui/react/theme/compiler';
import { writeFile } from 'node:fs/promises';
import type { UserConfig } from 'vite-plus';

/** The fonts a theme package ships. */
export interface ThemePackageFonts {
	/** Path of the theme's `fonts.css`, relative to the package root. */
	css: string;
	/** Fontsource files, as module specifiers such as `@fontsource/x/files/x-latin-400-normal.woff2`. */
	files: ReadonlyArray<string>;
	/** Licence files by name in `dist/fonts`, each a module specifier such as `@fontsource/x/LICENSE`. */
	licenses: Readonly<Record<string, string>>;
}

/**
 * The build for one theme package. `root` is the package's `vite.config.ts` URL, so fonts resolve
 * from that package's own dependencies.
 */
export function themePackage({
	fonts,
	root,
}: {
	fonts: ThemePackageFonts;
	root: string;
}): UserConfig {
	const require = createRequire(root);
	return {
		pack: {
			copy: [
				{ from: fileURLToPath(new URL(fonts.css, new URL('.', root))), to: 'dist' },
				...fonts.files.map((file) => ({ from: require.resolve(file), to: 'dist/fonts' })),
				...Object.entries(fonts.licenses).map(([name, specifier]) => ({
					from: require.resolve(specifier),
					rename: name,
					to: 'dist/fonts',
				})),
			],
			// Only Capsize's metrics may be inlined. Anything else from `node_modules` fails the build.
			deps: { neverBundle: ['@luke-ui/react'], onlyBundle: ['@capsizecss/metrics'] },
			dts: true,
			entry: { index: 'src/index.ts', input: 'src/input.ts' },
			exports: {
				customExports: {
					'./fonts.css': './dist/fonts.css',
					'./stylesheet.css': './dist/stylesheet.css',
				},
			},
			format: ['esm'],
			platform: 'neutral',
			plugins: [
				{
					buildStart() {
						this.addWatchFile(fileURLToPath(import.meta.resolve('@luke-ui/react/theme/compiler')));
					},
					name: 'luke-ui-theme-stylesheet',
					async writeBundle({ dir = 'dist' }) {
						const input = pathToFileURL(path.resolve(dir, 'input.js'));
						// Node caches imports by URL. Each rebuild needs the current input and compiler.
						input.search = `build=${randomUUID()}`;
						const compiler = new URL(import.meta.resolve('@luke-ui/react/theme/compiler'));
						compiler.search = input.search;
						const { theme } = await import(input.href);
						const { defineTheme }: typeof ThemeCompiler = await import(compiler.href);
						await writeFile(path.resolve(dir, 'stylesheet.css'), defineTheme(theme));
					},
				},
			],
			publint: true,
		},
	};
}
