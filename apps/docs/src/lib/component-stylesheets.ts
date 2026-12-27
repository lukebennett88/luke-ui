import { readdirSync, readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';

const GUIDE = 'docs/styling.mdx';
const GLOBAL_STYLESHEET = 'global';
const CSS_FENCE_PATTERN = /```css\n([\s\S]*?)```/g;
const IMPORT_PATTERN = /@import '@luke-ui\/react\/styles\/([\w-]+)\.css';/g;
const TABLE_ROW_PATTERN = /^\| (`[^|]+`) +\| (`[^|]+`) +\|$/gm;
const INLINE_CODE_PATTERN = /`([^`]+)`/g;
/** A class that only `:not()` names, such as a marker that `Prose` skips, needs no stylesheet. */
const NEGATED_SELECTOR_PATTERN = /:not\([^)]*\)/g;
const CLASS_SELECTOR_PATTERN = /\.([a-z_][\w-]*)/gi;
const RELATIVE_IMPORT_PATTERN = /(?:from|import)\s*"(\.[^"]+)"/g;
const STRING_PATTERN = /"([^"\n]*)"/g;
const LAYER_PATTERN = /^@layer luke-ui\.\w+ \{$/m;
const DIGIT_PATTERN = /\d/;
const WHITESPACE_PATTERN = /\s+/;

/**
 * Compares the stylesheet lists on the Styling guide with the built package. A component whose
 * stylesheet is missing from the guide renders without those styles, and nothing else reports it.
 */
export function findComponentStylesheetIssues(
	contentDir: string,
	reactPackageDir: string,
): Array<string> {
	const guide = readFileSync(resolve(contentDir, GUIDE), 'utf8');
	const distDir = resolve(reactPackageDir, 'dist');
	const stylesheets = readStylesheets(distDir);
	const issues: Array<string> = [];

	const names = stylesheets.map(({ name }) => name);
	const importLists = [...guide.matchAll(CSS_FENCE_PATTERN)]
		.map(([, css = '']) => [...css.matchAll(IMPORT_PATTERN)].map(([, name = '']) => name))
		.filter((imports) => imports.length > 0);
	const isInOrder = importLists.every(
		(imports) => imports.join() === names.filter((name) => imports.includes(name)).join(),
	);
	if (!isInOrder || !importLists.some((imports) => imports.length === names.length)) {
		issues.push(`${GUIDE}: import the component stylesheets in this order: ${names.join(', ')}`);
	}

	const documented = new Map<string, string>();
	for (const [, entrypoints = '', required = ''] of guide.matchAll(TABLE_ROW_PATTERN)) {
		for (const entrypoint of inlineCode(entrypoints)) {
			documented.set(entrypoint, inlineCode(required).join(', '));
		}
	}
	for (const [entrypoint, required] of requiredStylesheets(distDir, reactPackageDir, stylesheets)) {
		const expected = required.join(', ');
		const actual = documented.get(entrypoint) ?? '';
		documented.delete(entrypoint);
		if (actual === expected) continue;
		issues.push(
			`${GUIDE}: list the stylesheets for \`${entrypoint}\` as "${expected}", not "${actual}"`,
		);
	}
	for (const entrypoint of documented.keys()) {
		issues.push(`${GUIDE}: \`${entrypoint}\` has stylesheets listed but is not an entrypoint`);
	}
	return issues;
}

interface ComponentStylesheet {
	/** Classes that no earlier stylesheet styles. */
	classNames: ReadonlySet<string>;
	name: string;
}

/** The component stylesheets in the order `stylesheet.css` has them, which is cascade order. */
function readStylesheets(distDir: string): Array<ComponentStylesheet> {
	const fullCss = readFileSync(resolve(distDir, 'stylesheet.css'), 'utf8');
	const owned = new Set<string>();
	return readdirSync(resolve(distDir, 'styles'))
		.map((file) => {
			const source = readFileSync(resolve(distDir, 'styles', file), 'utf8');
			// Skip the layer order statement, which starts every stylesheet.
			const css = source.slice(source.search(LAYER_PATTERN));
			return { css, name: file.slice(0, -'.css'.length), position: fullCss.indexOf(css) };
		})
		.toSorted((a, b) => a.position - b.position)
		.map(({ css, name }) => {
			const classNames = new Set(
				[...css.replace(NEGATED_SELECTOR_PATTERN, '').matchAll(CLASS_SELECTOR_PATTERN)]
					.map(([, className = '']) => className)
					.filter((className) => DIGIT_PATTERN.test(className) && !owned.has(className)),
			);
			for (const className of classNames) owned.add(className);
			return { classNames, name };
		});
}

/** The component stylesheets each entrypoint needs besides the global one, from its class names. */
function requiredStylesheets(
	distDir: string,
	reactPackageDir: string,
	stylesheets: ReadonlyArray<ComponentStylesheet>,
): Map<string, Array<string>> {
	const manifest = JSON.parse(readFileSync(resolve(reactPackageDir, 'package.json'), 'utf8')) as {
		exports: Record<string, string>;
	};
	return new Map(
		Object.entries(manifest.exports)
			.filter(([, target]) => target.endsWith('.js'))
			.map(([subpath, target]) => {
				const classNames = classNamesIn(distDir, posix.relative('dist', posix.normalize(target)));
				const required = stylesheets
					.filter(
						(stylesheet) =>
							stylesheet.name !== GLOBAL_STYLESHEET &&
							[...stylesheet.classNames].some((className) => classNames.has(className)),
					)
					.map(({ name }) => name);
				return [subpath.slice(2), required];
			}),
	);
}

/** Every word in a string literal of a built module or the modules it imports. */
function classNamesIn(distDir: string, entry: string): ReadonlySet<string> {
	const classNames = new Set<string>();
	const files = new Set([entry]);
	// A set visits the files added while it iterates.
	for (const file of files) {
		const code = readFileSync(resolve(distDir, file), 'utf8');
		for (const [, specifier = ''] of code.matchAll(RELATIVE_IMPORT_PATTERN)) {
			files.add(posix.join(posix.dirname(file), specifier));
		}
		for (const [, text = ''] of code.matchAll(STRING_PATTERN)) {
			for (const word of text.split(WHITESPACE_PATTERN)) classNames.add(word);
		}
	}
	return classNames;
}

function inlineCode(source: string): Array<string> {
	return [...source.matchAll(INLINE_CODE_PATTERN)].map(([, code = '']) => code);
}
