import { readdirSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { parseSync } from 'oxc-parser';
import type { DocsPage } from './docs-pages.js';

const EXPORTS_DIR = 'packages/@luke-ui/react/src/exports';
const IDENTIFIER_PATTERN = /[\w$]+/g;

/** Entrypoints with no component guide. The guides under `/docs` name their exports instead. */
const ENTRYPOINTS_WITHOUT_GUIDE: Readonly<Record<string, string>> = {
	theme: 'The Styling and Theming guides cover the token contract.',
	'theme/compiler': 'The Authoring a theme guide covers the compiler.',
	utils: 'The Styling guide covers the styling helpers.',
};

/** Props types that need only a mention, not a props table. */
const PROPS_WITHOUT_TABLE: Readonly<Record<string, string>> = {
	TextElementProps: 'It is `TextProps` without `renderRoot`, so a table would repeat `TextProps`.',
};

/**
 * Compares the public exports of `@luke-ui/react` with the hosted docs, in both directions.
 *
 * - Every entrypoint has a guide whose `source` names it.
 * - Every `*Props` type has a props table on that guide.
 * - Every other export appears in inline code on that guide, or on a guide under `/docs`.
 * - Every props table names a type that its entrypoint exports.
 */
export function findExportCoverageIssues(
	pages: ReadonlyArray<DocsPage>,
	repoRoot: string,
): Array<string> {
	const issues: Array<string> = [];
	const authoredGuides = pages.filter((page) => page.file.startsWith('docs/'));
	const authoredNames = mentionedNames(authoredGuides);
	const allExports = new Set<string>();

	for (const file of exportModules(repoRoot)) {
		const source = `${EXPORTS_DIR}/${file}`;
		const entrypoint = file.slice(0, -'.ts'.length);
		const names = exportedNames(resolve(repoRoot, source));
		const guide = pages.find((page) => page.source === source);
		if (guide === undefined && !(entrypoint in ENTRYPOINTS_WITHOUT_GUIDE)) {
			issues.push(`${source}: no guide has this entrypoint as its \`source\``);
			continue;
		}

		const guideNames = mentionedNames(guide === undefined ? [] : [guide]);
		const tables = new Set((guide?.propsTables ?? []).map((table) => table.name));
		for (const name of names) {
			allExports.add(name);
			if (tables.has(name)) continue;
			if (guide !== undefined && name.endsWith('Props') && !(name in PROPS_WITHOUT_TABLE)) {
				issues.push(`${guide.file}: no props table for "${name}", exported from ${source}`);
			} else if (!guideNames.has(name) && !authoredNames.has(name)) {
				const where = guide === undefined ? 'a guide under docs/' : `${guide.file} or docs/`;
				issues.push(`${source}: export "${name}" is not in inline code on ${where}`);
			}
		}

		for (const { line, name } of guide?.propsTables ?? []) {
			if (names.has(name)) continue;
			issues.push(`${guide?.file}:${line}: props table names "${name}", which ${source} lacks`);
		}
	}

	for (const { file, propsTables } of authoredGuides) {
		for (const { line, name } of propsTables) {
			if (allExports.has(name)) continue;
			issues.push(`${file}:${line}: props table names "${name}", which no entrypoint exports`);
		}
	}

	return issues;
}

function exportModules(repoRoot: string): Array<string> {
	return readdirSync(resolve(repoRoot, EXPORTS_DIR), { encoding: 'utf8', recursive: true })
		.filter((file) => file.endsWith('.ts'))
		.map((file) => file.split(sep).join('/'))
		.toSorted();
}

function exportedNames(path: string): ReadonlySet<string> {
	const { staticExports } = parseSync(path, readFileSync(path, 'utf8')).module;
	return new Set(
		staticExports.flatMap((statement) =>
			statement.entries.map(({ exportName }) => {
				if (exportName.name === null) throw new Error(`${path} must name each export`);
				return exportName.name;
			}),
		),
	);
}

/** Every identifier in the inline code of `pages`, such as `Box` in `Box padding="space.16"`. */
function mentionedNames(pages: ReadonlyArray<DocsPage>): ReadonlySet<string> {
	return new Set(
		pages.flatMap((page) =>
			page.inlineCode.flatMap((code) => code.match(IDENTIFIER_PATTERN) ?? []),
		),
	);
}
