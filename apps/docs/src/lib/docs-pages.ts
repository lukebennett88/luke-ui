import { readFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { frontmatter } from 'fumadocs-core/content/md/frontmatter';
import { getTableOfContents } from 'fumadocs-core/content/toc';
import remarkMdx from 'remark-mdx';
import { visit } from 'unist-util-visit';
import { findMdxFiles } from './docs-mdx-files.js';
import { getMarkdownPagePath } from './markdown-page-path.js';

interface SourceNode {
	attributes?: Array<{ name?: string; value?: unknown }>;
	lang?: string | null;
	meta?: string | null;
	name?: string | null;
	position?: { start: { line: number } };
	type: string;
	url?: string;
	value?: string;
}

/** What the content checks read from one hosted page. Each `line` is a line in the source file. */
export interface DocsPage {
	/** Heading ids, computed by the same Fumadocs plugin that the site uses. */
	anchors: ReadonlySet<string>;
	/** Path below the content directory, such as `docs/styling.mdx`. */
	file: string;
	fences: Array<{ code: string; lang: string; line: number; meta: string }>;
	inlineCode: Array<string>;
	links: Array<{ href: string; line: number }>;
	/** Type names from `<component-props-table>` and `<auto-type-table>`. */
	propsTables: Array<{ line: number; name: string }>;
	/** The `source` frontmatter of a component guide. */
	source: string | undefined;
	url: string;
}

/** Parses every page below `contentDir` once. */
export function readDocsPages(contentDir: string): Promise<Array<DocsPage>> {
	return Promise.all(
		findMdxFiles(contentDir).map((path) =>
			readDocsPage(path, relative(resolve(contentDir), path).split(sep).join('/')),
		),
	);
}

async function readDocsPage(path: string, file: string): Promise<DocsPage> {
	const { content, data, matter } = frontmatter(readFileSync(path, 'utf8'));
	const page: Omit<DocsPage, 'anchors'> = {
		fences: [],
		file,
		inlineCode: [],
		links: [],
		propsTables: [],
		source: (data as { source?: string }).source,
		url: getMarkdownPagePath(file).slice(0, -'.md'.length),
	};
	const matterLines = matter.split('\n').length - 1;

	const collect = () => (tree: unknown) => {
		visit(tree as never, (node: SourceNode) => {
			const line = matterLines + (node.position?.start.line ?? 0);
			// A `definition` holds the URL of a reference link, such as `[text][ref]`.
			if (node.type === 'link' || node.type === 'definition') {
				page.links.push({ href: node.url ?? '', line });
			}
			if (node.type === 'inlineCode') page.inlineCode.push(node.value ?? '');
			if (node.type === 'code') {
				const { lang, meta, value } = node;
				page.fences.push({ code: value ?? '', lang: lang ?? '', line, meta: meta ?? '' });
			}

			const href = attribute(node, 'href');
			if (href !== undefined) page.links.push({ href, line });
			if (node.name === 'component-props-table' || node.name === 'auto-type-table') {
				page.propsTables.push({ line, name: attribute(node, 'name') ?? '' });
			}
		});
	};

	return { ...page, anchors: await readAnchors(content, [remarkMdx, collect]) };
}

/** The heading ids of a Markdown document. GitHub makes the same ids for a repository guide. */
export async function readAnchors(
	content: string,
	plugins: Parameters<typeof getTableOfContents>[1] = [],
): Promise<ReadonlySet<string>> {
	const headings = await getTableOfContents(content, plugins);
	return new Set(headings.map((heading) => heading.url.slice(1)));
}

function attribute(node: SourceNode, name: string): string | undefined {
	const value = node.attributes?.find((entry) => entry.name === name)?.value;
	return typeof value === 'string' ? value : undefined;
}
