import { themePackage } from '@luke-ui/theme-build';
import { defineConfig } from 'vite-plus';

export default defineConfig(
	themePackage({
		fonts: {
			css: 'src/fonts.css',
			files: [
				'@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2',
				'@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2',
			],
			licenses: {
				'OFL-Instrument-Sans.txt': '@fontsource-variable/instrument-sans/LICENSE',
				'OFL-JetBrains-Mono.txt': '@fontsource-variable/jetbrains-mono/LICENSE',
			},
		},
		root: import.meta.url,
	}),
);
