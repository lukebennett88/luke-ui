import { useEffect, useState } from 'react';
import type * as zbsearch from 'zbsearch';
import { withBasePath } from '../lib/base-path.js';
import { stripMdx } from './search-content.js';
import { rankSearch } from './search-ranking.js';
import type {
	BodyHit,
	IndexedHeading,
	IndexedPage,
	SearchIndexData,
	SearchPageResult,
} from './search-ranking.js';

export interface SearchState {
	results: Array<SearchPageResult>;
	/** Loading can include results from the previous query. */
	status: 'error' | 'idle' | 'loading' | 'ready';
}

interface SettledSearch extends SearchState {
	query: string;
	status: 'error' | 'ready';
}

/** The fields of an indexed record that search reads. The server writes them. */
interface IndexedRecord {
	breadcrumbs?: Array<string>;
	content: string;
	page_id: string;
	type: 'heading' | 'page' | 'text';
	url: string;
}

interface SearchIndex {
	db: Parameters<SearchEngine['search']>[0];
	engine: SearchEngine;
	headings: Array<IndexedHeading>;
	pages: Array<IndexedPage>;
}

type SearchEngine = typeof zbsearch;

/** How many body-text records the engine returns before ranking trims them to a few pages. */
const BODY_HIT_LIMIT = 200;
const DEBOUNCE_MS = 100;

const IDLE: SearchState = { results: [], status: 'idle' };
const LOADING: SearchState = { results: [], status: 'loading' };

let indexPromise: Promise<SearchIndex> | undefined;

/**
 * Searches the docs as `query` changes, after a short pause. The previous results stay on screen
 * while the next ones load, so typing does not flash the list empty. The downloads start when
 * search opens, so the first query waits less.
 */
export function useDocsSearchResults(query: string, isOpen: boolean): SearchState {
	const trimmed = query.trim();
	const [state, setState] = useState<SettledSearch | null>(null);

	useEffect(() => {
		if (isOpen) void loadIndex();
	}, [isOpen]);

	useEffect(() => {
		if (trimmed === '') return;
		let isCurrent = true;
		const timer = setTimeout(async () => {
			try {
				const results = await runSearch(trimmed);
				if (isCurrent) setState({ query: trimmed, results, status: 'ready' });
			} catch {
				if (isCurrent) setState({ query: trimmed, results: [], status: 'error' });
			}
		}, DEBOUNCE_MS);
		return () => {
			isCurrent = false;
			clearTimeout(timer);
		};
	}, [trimmed]);

	if (trimmed === '') {
		// Forget the last results, so reopening search never shows the previous query's.
		if (state !== null) setState(null);
		return IDLE;
	}
	if (state === null) return LOADING;
	return state.query === trimmed ? state : { results: state.results, status: 'loading' };
}

async function runSearch(query: string): Promise<Array<SearchPageResult>> {
	const index = await loadIndex();
	const found = await index.engine.search(index.db, {
		limit: BODY_HIT_LIMIT,
		properties: ['content'],
		term: query,
	});

	const bodyHits: Array<BodyHit> = [];
	for (const hit of found.hits) {
		const record = hit.document as unknown as IndexedRecord;
		if (record.type !== 'text') continue;
		const text = stripMdx(record.content);
		if (text === '') continue;
		bodyHits.push({ pageId: record.page_id, score: hit.score, text, url: record.url });
	}

	const data: SearchIndexData = { bodyHits, headings: index.headings, pages: index.pages };
	return rankSearch(data, query);
}

/**
 * Downloads the engine and the index the `/api/search` route exports, once, and loads one into the
 * other. A failed download is not cached, so the next search retries it.
 */
function loadIndex(): Promise<SearchIndex> {
	indexPromise ??= (async () => {
		const [engine, response] = await Promise.all([
			import('zbsearch'),
			fetch(withBasePath('/api/search', import.meta.env.BASE_URL)),
		]);
		if (!response.ok) throw new Error(`Search index request failed with ${response.status}.`);
		const data: unknown = await response.json();
		const db = engine.create({ language: 'english', schema: { content: 'string' } });
		engine.load(db, data as Parameters<SearchEngine['load']>[1]);

		const pages: Array<IndexedPage> = [];
		const headings: Array<IndexedHeading> = [];
		for (const record of readRecords(data)) {
			if (record.type === 'page') {
				pages.push({
					breadcrumbs: record.breadcrumbs ?? [],
					id: record.page_id,
					title: stripMdx(record.content),
					url: record.url,
				});
			} else if (record.type === 'heading') {
				headings.push({
					pageId: record.page_id,
					text: stripMdx(record.content),
					url: record.url,
				});
			}
		}
		return { db, engine, headings, pages };
	})();
	indexPromise.catch(() => {
		indexPromise = undefined;
	});
	return indexPromise;
}

/** Reads the engine's export format: its documents sit at `docs.docs`, keyed by id. */
function readRecords(data: unknown): Array<IndexedRecord> {
	if (typeof data !== 'object' || data === null || !('docs' in data)) return [];
	const { docs } = data;
	if (typeof docs !== 'object' || docs === null || !('docs' in docs)) return [];
	const { docs: byId } = docs;
	return typeof byId === 'object' && byId !== null
		? (Object.values(byId) as Array<IndexedRecord>)
		: [];
}
