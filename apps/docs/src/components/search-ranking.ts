import { queryTerms } from './search-content.js';

/*
 * Ranking for the docs search. The search engine scores every indexed string the same way, so a
 * long paragraph that says "but" outranks the page called "Button". Ranking therefore reads the
 * page titles and headings directly and uses the engine's score only to order body text: a title
 * match beats a heading match, which beats a body match. This module imports nothing from the
 * engine, so it runs in Node tests.
 */

export interface IndexedPage {
	breadcrumbs: ReadonlyArray<string>;
	id: string;
	title: string;
	url: string;
}

export interface IndexedHeading {
	pageId: string;
	text: string;
	url: string;
}

/** A body-text record the engine matched. A higher `score` is a better match. */
export interface BodyHit {
	pageId: string;
	score: number;
	text: string;
	url: string;
}

export interface SearchIndexData {
	bodyHits: ReadonlyArray<BodyHit>;
	headings: ReadonlyArray<IndexedHeading>;
	pages: ReadonlyArray<IndexedPage>;
}

export interface SearchResultHit {
	/** A heading hit shows its text. A body hit shows a snippet of it. */
	kind: 'heading' | 'text';
	/** The heading the body text sits under, when it sits under one. */
	section?: string | undefined;
	text: string;
	url: string;
}

export interface SearchPageResult {
	breadcrumbs: ReadonlyArray<string>;
	hits: ReadonlyArray<SearchResultHit>;
	id: string;
	/** How the title matched the query: `0` for no match, up to `4` for an exact match. */
	titleTier: number;
	title: string;
	url: string;
}

interface RankLimits {
	maxHitsPerPage: number;
	maxPages: number;
}

const DEFAULT_RANK_LIMITS: RankLimits = { maxHitsPerPage: 2, maxPages: 8 };

const NON_WORD_PATTERN = /[^\p{L}\p{N}]+/u;

/** How strongly `text` matches a query, from `0` (no match) to `4` (the same text). */
export function matchTier(text: string, terms: ReadonlyArray<string>): number {
	if (terms.length === 0) return 0;
	const normalised = text.toLowerCase();
	const phrase = terms.join(' ');
	if (normalised === phrase) return 4;
	if (normalised.startsWith(phrase)) return 3;
	const words = normalised.split(NON_WORD_PATTERN);
	if (terms.every((term) => words.some((word) => word.startsWith(term)))) return 2;
	if (terms.every((term) => normalised.includes(term))) return 1;
	return 0;
}

interface PageScore {
	bodyScore: number;
	headingHits: Array<SearchResultHit & { tier: number }>;
	headingTier: number;
	page: IndexedPage;
	textHits: Array<SearchResultHit & { containsPhrase: boolean; score: number }>;
	titleTier: number;
}

/**
 * Orders pages by how the query matched them: title first, then headings, then body text. Within a
 * title tier a shorter title ranks first, so "Button" precedes "Button primitive". Each page keeps
 * its best few hits. A page whose title matched shows only its heading hits, because the title is
 * already the answer.
 */
export function rankSearch(
	{ bodyHits, headings, pages }: SearchIndexData,
	query: string,
	limits: RankLimits = DEFAULT_RANK_LIMITS,
): Array<SearchPageResult> {
	const terms = queryTerms(query);
	if (terms.length === 0) return [];

	const phrase = terms.join(' ');
	const scores = new Map<string, PageScore>();
	const headingTextByUrl = new Map(headings.map((heading) => [heading.url, heading.text]));

	function scoreFor(page: IndexedPage) {
		let score = scores.get(page.id);
		if (!score) {
			score = {
				bodyScore: 0,
				headingHits: [],
				headingTier: 0,
				page,
				textHits: [],
				titleTier: matchTier(page.title, terms),
			};
			scores.set(page.id, score);
		}
		return score;
	}

	const pageById = new Map(pages.map((page) => [page.id, page]));

	for (const page of pages) {
		if (matchTier(page.title, terms) > 0) scoreFor(page);
	}

	for (const heading of headings) {
		const page = pageById.get(heading.pageId);
		const tier = matchTier(heading.text, terms);
		if (!page || tier === 0) continue;
		const score = scoreFor(page);
		score.headingTier = Math.max(score.headingTier, tier);
		score.headingHits.push({ kind: 'heading', text: heading.text, tier, url: heading.url });
	}

	for (const hit of bodyHits) {
		const page = pageById.get(hit.pageId);
		if (!page) continue;
		const score = scoreFor(page);
		score.bodyScore = Math.max(score.bodyScore, hit.score);
		const section = headingTextByUrl.get(hit.url);
		score.textHits.push({
			containsPhrase: hit.text.toLowerCase().includes(phrase),
			kind: 'text',
			score: hit.score,
			text: hit.text,
			url: hit.url,
			...(section === undefined ? {} : { section }),
		});
	}

	return [...scores.values()]
		.toSorted(compareScores)
		.slice(0, limits.maxPages)
		.map((score) => ({
			breadcrumbs: score.page.breadcrumbs,
			hits: pickHits(score, limits.maxHitsPerPage),
			id: score.page.id,
			title: score.page.title,
			titleTier: score.titleTier,
			url: score.page.url,
		}));
}

function compareScores(a: PageScore, b: PageScore) {
	if (a.titleTier !== b.titleTier) return b.titleTier - a.titleTier;
	if (a.titleTier > 1 && a.page.title.length !== b.page.title.length) {
		return a.page.title.length - b.page.title.length;
	}
	if (a.headingTier !== b.headingTier) return b.headingTier - a.headingTier;
	return b.bodyScore - a.bodyScore;
}

function pickHits(score: PageScore, maxHits: number): Array<SearchResultHit> {
	const headingHits = score.headingHits
		.toSorted((a, b) => b.tier - a.tier)
		.slice(0, maxHits)
		.map(({ kind, text, url }): SearchResultHit => ({ kind, text, url }));
	// A matched title is already the answer, so body text would only add noise.
	if (score.titleTier > 1) return headingHits;

	const textHits = score.textHits
		.toSorted((a, b) => Number(b.containsPhrase) - Number(a.containsPhrase) || b.score - a.score)
		.map(({ kind, section, text, url }): SearchResultHit => ({ kind, section, text, url }));

	return [...headingHits, ...textHits].slice(0, maxHits);
}
