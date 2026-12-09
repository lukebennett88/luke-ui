import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, inject, test } from 'vite-plus/test';
import { builtAssets, packageContentProblems, run, tryRun } from './environment.js';

const { consumers, react, themes } = inject('packedConsumer');

// Each theme ships its own families as Latin-subset woff2 files, with the licence of every package
// they come from.
const THEME_FONT_FILES: Record<string, ReadonlyArray<string>> = {
	'@luke-ui/theme-paper': [
		'dist/fonts/ibm-plex-mono-latin-400-normal.woff2',
		'dist/fonts/ibm-plex-mono-latin-600-normal.woff2',
		'dist/fonts/ibm-plex-sans-latin-wght-normal.woff2',
		'dist/fonts/ibm-plex-serif-latin-600-normal.woff2',
		'dist/fonts/OFL-IBM-Plex-Mono.txt',
		'dist/fonts/OFL-IBM-Plex-Sans.txt',
		'dist/fonts/OFL-IBM-Plex-Serif.txt',
	],
	'@luke-ui/theme-tactile': [
		'dist/fonts/instrument-sans-latin-wght-normal.woff2',
		'dist/fonts/jetbrains-mono-latin-wght-normal.woff2',
		'dist/fonts/OFL-Instrument-Sans.txt',
		'dist/fonts/OFL-JetBrains-Mono.txt',
	],
};

describe.skipIf(themes.length === 0)('the packed theme packages', () => {
	for (const theme of themes) {
		const { files, manifest } = theme;

		test(`${manifest.name} ships its exports, declarations, and font, and peers on React`, () => {
			expect(packageContentProblems(theme)).toEqual({ missingTargets: [], unpublished: [] });
			const declarations = Object.values(manifest.exports)
				.filter((target) => target.endsWith('.js'))
				.map((target) => `${target.slice(2, -'.js'.length)}.d.ts`);
			expect(declarations.filter((file) => !files.includes(file))).toEqual([]);
			expect(files).toEqual(
				expect.arrayContaining(['dist/fonts.css', ...(THEME_FONT_FILES[manifest.name] ?? [])]),
			);
			expect(THEME_FONT_FILES).toHaveProperty([manifest.name]);
			expect(manifest.peerDependencies).toEqual({ '@luke-ui/react': `^${react.manifest.version}` });
			expect(manifest.dependencies ?? {}).toEqual({});
		});
	}

	for (const consumer of consumers) {
		describe(`consumer with ${consumer.label}`, () => {
			const { dir } = consumer;
			const require = createRequire(path.join(dir, 'package.json'));

			test('resolves every theme package export with valid peers', () => {
				for (const { manifest } of themes) {
					for (const subpath of Object.keys(manifest.exports)) {
						const specifier =
							subpath === '.' ? manifest.name : `${manifest.name}/${subpath.slice(2)}`;
						const resolved = realpathSync(require.resolve(specifier));
						expect({ installed: resolved.startsWith(realpathSync(dir)), specifier }).toEqual({
							installed: true,
							specifier,
						});
					}
				}
				// `npm ls` exits non-zero on a missing or invalid peer.
				expect(tryRun('npm', ['ls', '--all'], dir)).toBe('');
			});

			test('names each theme stylesheet with the class its root entry exports', () => {
				for (const { manifest } of themes) {
					const themeClassName = run(
						'node',
						[
							'--input-type=module',
							'-e',
							`import { themeClassName } from '${manifest.name}'; process.stdout.write(themeClassName);`,
						],
						dir,
					);
					const css = readFileSync(require.resolve(`${manifest.name}/stylesheet.css`), 'utf8');
					expect({
						name: manifest.name,
						selects: css.includes(`:where(html).${themeClassName} {`),
					}).toEqual({ name: manifest.name, selects: true });
				}
			});

			test('keeps each theme stylesheet and its font in a Vite build', () => {
				const assets = builtAssets(dir);
				const css = assets.read('.css');
				const fonts = assets.names.filter((name) => name.endsWith('.woff2'));
				expect(fonts).not.toEqual([]);
				for (const font of fonts) expect(css).toContain(font);
				for (const { manifest } of themes) {
					expect(css).toContain(`:where(html).luke-ui-${manifest.name.slice('@luke-ui/'.length)}`);
				}
			});
		});
	}
});
