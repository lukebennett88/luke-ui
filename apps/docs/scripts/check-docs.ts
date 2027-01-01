import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findComponentDocContractIssues } from '../src/lib/component-doc-contract.js';
import {
	buildComponentGuideInventory,
	findComponentGuideFiles,
	findGuideNavigationIssues,
	findGuideSourceIssues,
	findRepeatedMetadataIssues,
} from '../src/lib/component-guide-inventory.js';
import { findDocsLinkIssues } from '../src/lib/docs-links.js';
import { findMdxFiles } from '../src/lib/docs-mdx-files.js';
import { readDocsPages } from '../src/lib/docs-pages.js';
import type { DocsPage } from '../src/lib/docs-pages.js';
import { extractProseForRules, findProseRuleLabels } from '../src/lib/docs-prose-rules.js';
import { exampleBlockSources } from '../src/lib/example-block-sources.js';
import { findExportCoverageIssues } from '../src/lib/export-coverage.js';

const MARKDOWN_H2_PATTERN = /^##\s+(.+?)\s*$/;
const FENCED_CODE_PATTERN = /```[\s\S]*?```/g;
const PROPS_TABLE_TAG_PATTERN = /<component-props-table\b/g;
const IMPORT_PATTERN = /^import\b/m;
const POINTER_CURSOR_PATTERN = /\bcursor:\s*'pointer'/;
const SCRIPT_LANGUAGES = new Set(['javascript', 'js', 'jsx', 'ts', 'tsx', 'typescript']);

const scriptDir = dirname(fileURLToPath(import.meta.url));
const docsAppRoot = resolve(scriptDir, '..');
const repoRoot = resolve(docsAppRoot, '../..');
const docsSrcDir = resolve(docsAppRoot, 'src');
const contentDir = resolve(docsAppRoot, 'content/docs');
const componentsDir = resolve(contentDir, 'components');
const authoredDocsDir = resolve(contentDir, 'docs');
const internalDocsDir = resolve(repoRoot, 'docs');
const reactPackageDir = resolve(repoRoot, 'packages/@luke-ui/react');
const reactPackageJsonPath = resolve(reactPackageDir, 'package.json');

const GROUPS_REQUIRING_ACCESSIBILITY = new Set(['actions', 'feedback', 'forms']);

const BEST_PRACTICES = 'Best practices';
const ANATOMY = 'Anatomy';
const ACCESSIBILITY = 'Accessibility';
const API = 'API';
const CONTINUE_LEARNING = 'Continue learning';

const FORBIDDEN_COMPONENT_HEADINGS: Readonly<Record<string, string>> = {
	Primitive: 'link to the primitive inline in prose instead',
	'Continue learning': 'Continue learning belongs on authored guides, not component guides',
	'Next steps': 'link to the next component inline in prose instead',
	'Related components': 'link to other components inline in prose instead',
};

/** Every docs convention violation, one message each. */
async function findDocsIssues(): Promise<Array<string>> {
	const componentGuides = findComponentGuideFiles(componentsDir);
	const inventory = buildComponentGuideInventory({
		componentsDir,
		guides: componentGuides,
		reactPackageJsonPath,
	});
	const pages = await readDocsPages(contentDir);

	return [
		...findComponentDocContractIssues({ docsDir: componentsDir }),
		...componentGuides.flatMap(findComponentHeadingIssues),
		...findAuthoredGuideFiles().flatMap(findContinueLearningIssues),
		...findGuideNavigationIssues(inventory),
		...findRepeatedMetadataIssues(inventory),
		...findGuideSourceIssues(inventory, reactPackageDir),
		...findExportCoverageIssues(pages, repoRoot),
		...(await findDocsLinkIssues(pages, repoRoot)),
		...pages.flatMap(findInlineExampleIssues),
		...findSharedExampleIssues(),
		...findProseIssues(),
		...findPointerCursorIssues(),
	];
}

/**
 * Type checking cannot reach a fence, so a complete example lives in a file. A fence that stays
 * inline says `fragment` after its language. A fence with an import counts as complete.
 */
function findInlineExampleIssues({ fences, file }: DocsPage): Array<string> {
	return fences.flatMap(({ code, lang, line, meta }) => {
		if (!SCRIPT_LANGUAGES.has(lang)) return [];
		if (meta === 'fragment' && !IMPORT_PATTERN.test(code)) return [];
		return [
			`${file}:${line}: move this ${lang} example to src/samples, or mark a short piece with no import as \`\`\`${lang} fragment`,
		];
	});
}

/** Links already set their own cursor, so a docs stylesheet never needs `pointer`. */
function findPointerCursorIssues(): Array<string> {
	return readdirSync(docsSrcDir, { encoding: 'utf8', recursive: true })
		.filter((file) => file.endsWith('.css.ts'))
		.filter((file) => POINTER_CURSOR_PATTERN.test(readFileSync(resolve(docsSrcDir, file), 'utf8')))
		.map((file) => {
			return `apps/docs/src/${file}: only links get cursor: pointer (docs/STYLING.md#implementation-rules)`;
		});
}

function findAuthoredGuideFiles(): Array<{ relativePath: string; source: string }> {
	return findMdxFiles(authoredDocsDir).flatMap((file) => {
		if (dirname(file) !== authoredDocsDir) return [];

		return [
			{
				relativePath: `docs/${basename(file)}`,
				source: readFileSync(file, 'utf8'),
			},
		];
	});
}

function findComponentHeadingIssues(guide: {
	group: string;
	relativePath: string;
	source: string;
}): Array<string> {
	const issues: Array<string> = [];
	const headings = markdownH2s(guide.source);
	const isPrimitive = guide.group === 'primitives';
	// The furthest part of the guide reached so far, in the order the parts must appear.
	let section: 'opening' | 'features' | 'accessibility' | 'api' = 'opening';

	for (const heading of headings) {
		const replacement = FORBIDDEN_COMPONENT_HEADINGS[heading];
		if (replacement !== undefined) {
			issues.push(`${guide.relativePath}: heading "${heading}" is not allowed (${replacement})`);
			continue;
		}

		if (heading === ANATOMY && !isPrimitive) {
			issues.push(`${guide.relativePath}: "${ANATOMY}" is only allowed on primitive guides`);
		}

		if (section === 'api') {
			issues.push(`${guide.relativePath}: "${API}" must be the last heading`);
			continue;
		}

		if (heading === API) {
			section = 'api';
			continue;
		}

		if (heading === BEST_PRACTICES) {
			if (section !== 'opening') {
				issues.push(`${guide.relativePath}: "${BEST_PRACTICES}" must come before feature sections`);
			}
			continue;
		}

		if (heading === ANATOMY) {
			if (section === 'accessibility') {
				issues.push(`${guide.relativePath}: "${ANATOMY}" must come before "${ACCESSIBILITY}"`);
			} else {
				section = 'features';
			}
			continue;
		}

		if (heading === ACCESSIBILITY) {
			section = 'accessibility';
			continue;
		}

		if (section === 'accessibility') {
			issues.push(
				`${guide.relativePath}: feature section "${heading}" must come before "${ACCESSIBILITY}"`,
			);
		} else {
			section = 'features';
		}
	}

	if (GROUPS_REQUIRING_ACCESSIBILITY.has(guide.group) && !headings.includes(ACCESSIBILITY)) {
		issues.push(`${guide.relativePath}: missing required "${ACCESSIBILITY}" heading`);
	}

	issues.push(...findApiSectionIssues(guide));

	return issues;
}

/**
 * A component guide always declares `source:`, so it must document its public API: an `## API`
 * heading holding at least one `<component-props-table>` tag, and no such tag outside that section.
 */
function findApiSectionIssues(guide: { relativePath: string; source: string }): Array<string> {
	const headings = markdownH2s(guide.source);
	const apiSection = lastH2Section(guide.source, API) ?? '';
	const tagsInApiSection = apiSection.match(PROPS_TABLE_TAG_PATTERN) ?? [];
	const tagsAnywhere = guide.source.match(PROPS_TABLE_TAG_PATTERN) ?? [];

	if (!headings.includes(API) || tagsInApiSection.length === 0) {
		return [
			`${guide.relativePath}: missing required "${API}" section with a component-props-table`,
		];
	}

	if (tagsAnywhere.length !== tagsInApiSection.length) {
		return [`${guide.relativePath}: component-props-table must sit under "${API}"`];
	}

	return [];
}

function findContinueLearningIssues(file: { relativePath: string; source: string }): Array<string> {
	const headings = markdownH2s(file.source);
	const lastHeading = headings.at(-1);
	if (lastHeading !== CONTINUE_LEARNING) {
		return [`${file.relativePath}: last H2 must be "${CONTINUE_LEARNING}" with <Cards>`];
	}

	const section = lastH2Section(file.source, CONTINUE_LEARNING);
	if (section === undefined || !section.includes('<Cards>')) {
		return [`${file.relativePath}: "${CONTINUE_LEARNING}" must contain <Cards>`];
	}

	return [];
}

function findSharedExampleIssues(): Array<string> {
	const pagesBySrc = new Map<string, Set<string>>();

	for (const file of findMdxFiles(contentDir)) {
		const relativePath = posixRelative(contentDir, file);
		for (const src of exampleBlockSources(readFileSync(file, 'utf8'))) {
			const pages = pagesBySrc.get(src) ?? new Set<string>();
			pages.add(relativePath);
			pagesBySrc.set(src, pages);
		}
	}

	const issues: Array<string> = [];
	for (const [src, pages] of [...pagesBySrc.entries()].toSorted(([a], [b]) => a.localeCompare(b))) {
		if (pages.size < 2) continue;
		issues.push(`${src}: referenced from more than one page (${[...pages].join(', ')})`);
	}
	return issues;
}

function findProseIssues(): Array<string> {
	const issues: Array<string> = [];

	for (const file of findMdxFiles(contentDir)) {
		issues.push(...matchProsePatterns(posixRelative(contentDir, file), readFileSync(file, 'utf8')));
	}

	for (const entry of readdirSync(internalDocsDir, { withFileTypes: true })) {
		if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
		const file = resolve(internalDocsDir, entry.name);
		issues.push(...matchProsePatterns(`docs/${entry.name}`, readFileSync(file, 'utf8')));
	}

	return issues;
}

function matchProsePatterns(relativePath: string, source: string): Array<string> {
	const prose = extractProseForRules(source);
	return findProseRuleLabels(prose).map((label) => `${relativePath}: ${label}`);
}

/** H2 titles in document order, ignoring fenced code. */
function markdownH2s(source: string): Array<string> {
	const headings: Array<string> = [];
	for (const line of stripFencedCode(source).split('\n')) {
		const match = MARKDOWN_H2_PATTERN.exec(line);
		if (match?.[1] !== undefined) headings.push(match[1]);
	}
	return headings;
}

function lastH2Section(source: string, heading: string): string | undefined {
	const stripped = stripFencedCode(source);
	const marker = `\n## ${heading}`;
	const start = stripped.lastIndexOf(marker);
	if (start === -1) {
		return stripped.startsWith(`## ${heading}`) ? stripped : undefined;
	}
	return stripped.slice(start);
}

function stripFencedCode(source: string): string {
	return source.replace(FENCED_CODE_PATTERN, '');
}

function posixRelative(from: string, to: string): string {
	return relative(from, to).split('\\').join('/');
}

const issues = await findDocsIssues();
for (const issue of issues) console.error(`check:docs: ${issue}`);
if (issues.length > 0) process.exitCode = 1;
else console.log('check:docs: no violations.');
