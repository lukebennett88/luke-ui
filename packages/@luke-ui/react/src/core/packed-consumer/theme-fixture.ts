/**
 * The theme consumer: typed imports of each packed theme package, and one page per theme that loads
 * its stylesheet and fonts the way the Installation guide does.
 */

import type { ConsumerFixture, PackedPackage } from './environment.js';

export function themeFixture(themes: Array<PackedPackage>): ConsumerFixture {
	const files: Record<string, string> = { 'theme-app.ts': THEME_APP };
	for (const { manifest } of themes) {
		const name = manifest.name.slice('@luke-ui/theme-'.length);
		files[`${name}.html`] = themePage(name);
		files[`src/${name}.js`] = themeEntry(manifest.name);
	}
	return {
		dependencies: Object.assign({}, ...themes.map((theme) => theme.installSpecs)),
		devDependencies: {},
		files,
		prepare: [],
		typeChecked: ['theme-app.ts'],
	};
}

/** A page themed by one theme's identity class on `<html>`. */
function themePage(name: string): string {
	return `<!doctype html>
<html lang="en" class="luke-ui-theme-${name}">
	<head>
		<meta charset="utf-8" />
		<title>${name}</title>
	</head>
	<body>
		<p style="font-family: var(--luke-font-body-font-family)">${name} body text</p>
		<script type="module" src="/src/${name}.js"></script>
	</body>
</html>
`;
}

function themeEntry(packageName: string): string {
	return `import '@luke-ui/react/stylesheet.css';
import '${packageName}/stylesheet.css';
import '${packageName}/fonts.css';
`;
}

/** Typed usage of the theme packages through their published declarations. */
const THEME_APP = `
import type { ThemeInput } from '@luke-ui/react/theme/compiler';
import { themeClassName as paperClassName } from '@luke-ui/theme-paper';
import { theme as paperTheme } from '@luke-ui/theme-paper/input';
import { themeClassName as tactileClassName } from '@luke-ui/theme-tactile';
import { theme as tactileTheme } from '@luke-ui/theme-tactile/input';

export const classNames: Array<string> = [paperClassName, tactileClassName];
export const inputs: Array<ThemeInput> = [paperTheme, tactileTheme];
`;
