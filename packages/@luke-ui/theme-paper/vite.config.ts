import { themePackage } from '@luke-ui/theme-build';
import { defineConfig } from 'vite-plus';

export default defineConfig(
	themePackage({
		fonts: {
			css: 'src/fonts.css',
			files: [
				'@fontsource-variable/geist/files/geist-latin-wght-normal.woff2',
				'@fontsource/geist-serif/files/geist-serif-latin-400-normal.woff2',
				'@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2',
			],
			licenses: {
				'OFL-Geist-Mono.txt': '@fontsource-variable/geist-mono/LICENSE',
				'OFL-Geist-Serif.txt': '@fontsource/geist-serif/LICENSE',
				'OFL-Geist.txt': '@fontsource-variable/geist/LICENSE',
			},
		},
		root: import.meta.url,
	}),
);
