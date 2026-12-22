/**
 * Specifiers the compiler itself needs at runtime: React, the DOM renderer, and
 * the automatic JSX runtime that compiled code imports.
 */
export const PLAYGROUND_BASE_SPECIFIERS = [
	'react',
	'react-dom',
	'react-dom/client',
	'react/jsx-runtime',
] as const;

const RUNNABLE_TARGET_PATTERN = /\.(?:c|m)?js$/;
const IMPORT_SPECIFIER_PATTERN = /\bfrom\s+["']([^"']+)["']/g;
const SIDE_EFFECT_IMPORT_PATTERN = /^import\s+["']([^"']+)["']/gm;

/**
 * Import specifiers for a package's JavaScript subpath exports, sorted. `.` maps to the package name
 * and `./button` maps to `<packageName>/button`. Skips `*` patterns, which name no one module.
 */
export function packageExportSpecifiers(
	packageName: string,
	exportsMap: Readonly<Record<string, string>>,
): Array<string> {
	return Object.entries(exportsMap)
		.filter(([subpath, target]) => !subpath.includes('*') && RUNNABLE_TARGET_PATTERN.test(target))
		.map(([subpath]) => (subpath === '.' ? packageName : `${packageName}/${subpath.slice(2)}`))
		.toSorted();
}

export function canRunInPlayground(source: string, specifiers: ReadonlySet<string>): boolean {
	return importSpecifiersFromSource(source).every((specifier) => specifiers.has(specifier));
}

function importSpecifiersFromSource(source: string): Array<string> {
	const specifiers: Array<string> = [];

	for (const pattern of [IMPORT_SPECIFIER_PATTERN, SIDE_EFFECT_IMPORT_PATTERN]) {
		for (const match of source.matchAll(pattern)) {
			const specifier = match[1];
			if (specifier !== undefined) specifiers.push(specifier);
		}
	}

	return specifiers;
}
