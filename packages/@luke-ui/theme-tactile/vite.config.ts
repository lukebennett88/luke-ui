import { themePackage } from '@luke-ui/theme-build';
import { defineConfig } from 'vite-plus';

export default defineConfig(
	themePackage({
		fonts: {
			css: 'src/fonts.css',
			files: [
				'@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2',
				'@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2',
				'@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2',
				'@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2',
			],
			licenses: {
				'OFL-Bricolage-Grotesque.txt': '@fontsource-variable/bricolage-grotesque/LICENSE',
				'OFL-DM-Mono.txt': '@fontsource/dm-mono/LICENSE',
				'OFL-Public-Sans.txt': '@fontsource-variable/public-sans/LICENSE',
			},
		},
		root: import.meta.url,
	}),
);
