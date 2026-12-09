import type { StructuredData } from 'fumadocs-core/mdx-plugins';
import type { Node, Root } from 'fumadocs-core/page-tree';
import { stripMdx, tableRowTexts } from './search-content.js';

/**
 * Plain text for the search index. Component lines such as `<ExampleBlock … />` and bare Markdown
 * markers go, and each table becomes one record per row, so a hit is the row that matched.
 */
export function cleanStructuredData(data: StructuredData): StructuredData {
	return {
		contents: data.contents.flatMap(({ content, heading }) => {
			const texts = tableRowTexts(content) ?? [stripMdx(content)];
			return texts.filter((text) => text !== '').map((text) => ({ content: text, heading }));
		}),
		headings: data.headings
			.map(({ content, id }) => ({ content: stripMdx(content), id }))
			.filter(({ content }) => content !== ''),
	};
}

/** What the sidebar's top-level sections are called in a result's breadcrumb. */
const SECTION_NAMES: Record<string, string> = {
	components: 'Components',
	docs: 'Docs',
};

/**
 * A page's breadcrumb: its section and the sidebar group it sits in, such as
 * `Components › Actions`. Fumadocs' own breadcrumb repeats the section's name and is empty for
 * pages whose group is a folder, so this builds one from the URL and the page tree. A segment that
 * repeats its neighbour or the page title is dropped.
 */
export function createBreadcrumbs({
	title,
	tree,
	url,
}: {
	title: string;
	tree: Root;
	url: string;
}): Array<string> {
	const section = SECTION_NAMES[url.split('/')[1] ?? ''];
	const group = findGroupInTree(tree, url);
	const crumbs: Array<string> = [];
	for (const crumb of [section, group]) {
		if (crumb === undefined || crumb === '') continue;
		if (crumb === crumbs.at(-1) || crumb === title) continue;
		crumbs.push(crumb);
	}
	return crumbs;
}

/**
 * The name of the separator or folder a page sits under. A separator names every page after it
 * until the next one, and a non-root folder names the pages inside it.
 */
function findGroup(
	nodes: ReadonlyArray<Node>,
	url: string,
	inherited?: string,
): string | undefined {
	let group = inherited;
	for (const node of nodes) {
		if (node.type === 'separator') {
			group = typeof node.name === 'string' ? node.name : undefined;
		} else if (node.type === 'page') {
			if (node.url === url) return group;
		} else if (node.type === 'folder') {
			const folderName = !node.root && typeof node.name === 'string' ? node.name : group;
			const found = findGroup(
				node.index ? [node.index, ...node.children] : node.children,
				url,
				folderName,
			);
			if (found !== undefined) return found;
		}
	}
	return undefined;
}

function findGroupInTree(tree: Root, url: string): string | undefined {
	for (let root: Root | undefined = tree; root; root = root.fallback) {
		const found = findGroup(root.children, url);
		if (found !== undefined) return found;
	}
	return undefined;
}
