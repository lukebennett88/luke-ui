import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { readAnchors } from './docs-pages.js';
import type { DocsPage } from './docs-pages.js';
import { GITHUB_REPO_URL } from './github.js';

const SITE_ORIGIN = 'https://docs.invalid';
const TRAILING_SLASH_PATTERN = /\/$/;
/** A file or directory on this repository's default branch, after `GITHUB_REPO_URL`. */
const REPO_PATH_PATTERN = /^\/(?:blob|tree)\/main\/(.+)$/;
/** Routes that no MDX file backs. */
const APP_ROUTES = ['', '/playground'];

/**
 * Broken internal links and anchors, and links to a missing file or heading in this repository. It
 * reads local files only, so it skips every other external link.
 */
export async function findDocsLinkIssues(
	pages: ReadonlyArray<DocsPage>,
	repoRoot: string,
): Promise<Array<string>> {
	const anchorsByUrl = new Map<string, ReadonlySet<string>>([
		...APP_ROUTES.map((route) => [route, new Set<string>()] as const),
		...pages.map((page) => [page.url, page.anchors] as const),
	]);

	const issues = await Promise.all(
		pages.flatMap((page) =>
			page.links.map(async ({ href, line }) => {
				const problem = await findLinkProblem(href, page.url, anchorsByUrl, repoRoot);
				return problem === undefined ? [] : [`${page.file}:${line}: link "${href}" ${problem}`];
			}),
		),
	);
	return issues.flat();
}

async function findLinkProblem(
	href: string,
	pageUrl: string,
	anchorsByUrl: ReadonlyMap<string, ReadonlySet<string>>,
	repoRoot: string,
): Promise<string | undefined> {
	// A page's canonical URL ends in a slash, which changes where a relative link points.
	const base = `${SITE_ORIGIN}${pageUrl}/`;
	if (!URL.canParse(href, base)) return 'is not a valid URL';
	const url = new URL(href, base);
	const anchor = decode(url.hash.slice(1));

	if (url.origin === SITE_ORIGIN) {
		const anchors = anchorsByUrl.get(url.pathname.replace(TRAILING_SLASH_PATTERN, ''));
		if (anchors === undefined) return 'has no page';
		return anchor === '' || anchors.has(anchor) ? undefined : 'has no matching heading';
	}

	const location = `${url.origin}${url.pathname}`;
	if (!location.startsWith(GITHUB_REPO_URL)) return;
	const repoPath = REPO_PATH_PATTERN.exec(location.slice(GITHUB_REPO_URL.length))?.[1];
	if (repoPath === undefined) return;
	const path = resolve(repoRoot, decode(repoPath));
	if (!existsSync(path)) return 'names a missing file';
	if (anchor === '' || !path.endsWith('.md')) return;
	const anchors = await readAnchors(readFileSync(path, 'utf8'));
	return anchors.has(anchor) ? undefined : 'has no matching heading';
}

/** Leaves a malformed escape as it is, so the link is reported as broken instead of throwing. */
function decode(text: string): string {
	try {
		return decodeURIComponent(text);
	} catch {
		return text;
	}
}
