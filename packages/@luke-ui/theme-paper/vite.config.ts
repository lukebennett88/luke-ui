import { themePackage } from '@luke-ui/theme-build';
import { defineConfig } from 'vite-plus';

export default defineConfig(
	themePackage({
		fonts: {
			css: 'src/fonts.css',
			files: [
				'@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2',
				'@fontsource/ibm-plex-serif/files/ibm-plex-serif-latin-600-normal.woff2',
				'@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
				'@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2',
			],
			licenses: {
				'OFL-IBM-Plex-Mono.txt': '@fontsource/ibm-plex-mono/LICENSE',
				'OFL-IBM-Plex-Sans.txt': '@fontsource-variable/ibm-plex-sans/LICENSE',
				'OFL-IBM-Plex-Serif.txt': '@fontsource/ibm-plex-serif/LICENSE',
			},
		},
		root: import.meta.url,
	}),
);
