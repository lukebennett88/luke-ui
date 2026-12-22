import { findPath } from 'fumadocs-core/page-tree';
import type { Folder, Node, Root } from 'fumadocs-core/page-tree';

const TRAILING_SLASH_PATTERN = /\/+$/;

export function normalisePathname(pathname: string) {
	return pathname.replace(TRAILING_SLASH_PATTERN, '') || '/';
}

/**
 * A `[Name](url)` entry in `meta.json`. It points at a page from another section and has no file of
 * its own, so it is never where that page sits.
 */
export function isNavLink(node: Node) {
	return node.type === 'page' && node.$ref === undefined;
}

/** The nodes that lead to the page with this URL, or `null` for a page outside the tree. */
export function findPagePath(tree: Root, url: string): Array<Node> | null {
	const pageUrl = normalisePathname(url);
	const isPage = (node: Node) =>
		node.type === 'page' && !isNavLink(node) && normalisePathname(node.url) === pageUrl;

	for (let current: Root | undefined = tree; current; current = current.fallback) {
		const path = findPath(current.children, isPage);
		if (path) return path;
	}
	return null;
}

/**
 * Names the sidebar section a page belongs to: the separator it sits under in its root folder, or
 * that folder's title when there is none. Reads the server page tree, whose names are still the
 * plain strings from `meta.json` and frontmatter. Returns `null` for a page outside the tree.
 */
export function findPageSectionName(tree: Root, url: string): string | null {
	// The path lists the separator before each node it passes through, so the node after the root
	// folder is the page's section separator when it has one.
	const path = findPagePath(tree, url);
	if (!path) return null;

	const rootIndex = path.findLastIndex(
		(node): node is Folder => node.type === 'folder' && node.root === true,
	);
	const sectionNode = path[rootIndex + 1];
	if (sectionNode?.type === 'separator') return textName(sectionNode.name);
	const rootFolder = path[rootIndex];
	return rootFolder ? textName(rootFolder.name) : null;
}

function textName(name: Node['name']) {
	return typeof name === 'string' ? name : null;
}
