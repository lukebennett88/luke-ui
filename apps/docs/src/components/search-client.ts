import { useEffect, useState } from 'react';
import { create, load, search } from 'zbsearch';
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

/** The fields of an indexed record that search reads. The server writes them. */
interface IndexedRecord {
	breadcrumbs?: Array<string>;
	content: string;
	page_id: string;
	type: 'heading' | 'page' | 'text';
	url: string;
}

interface SearchIndex {
	db: ReturnType<typeof createDatabase>;
	headings: Array<IndexedHeading>;
	pages: Array<IndexedPage>;
}

/** How many body-text records the engine returns before ranking trims them to a few pages. */
const BODY_HIT_LIMIT = 200;
const DEBOUNCE_MS = 100;

function createDatabase() {
	return create({ language: 'english', schema: { content: 'string' } });
}

let indexPromise: Promise<SearchIndex> | undefined;

/**
 * Downloads the index the `/api/search` route exports, once, and loads it into the engine. A failed
 * download is not cached, so the next search retries it.
 */
function loadIndex(): Promise<SearchIndex> {
	indexPromise ??= (async () => {
		const response = await fetch(withBasePath('/api/search', import.meta.env.BASE_URL));
		if (!response.ok) throw new Error(`Search index request failed with ${response.status}.`);
		const data: unknown = await response.json();
		const db = createDatabase();
		load(db, data as Parameters<typeof load>[1]);

		const records = readRecords(data);
		const pages = records
			.filter((record) => record.type === 'page')
			.map((record): IndexedPage => ({
				breadcrumbs: record.breadcrumbs ?? [],
				id: record.page_id,
				title: stripMdx(record.content),
				url: record.url,
			}));
		const headings = records
			.filter((record) => record.type === 'heading')
			.map((record): IndexedHeading => ({
				pageId: record.page_id,
				text: stripMdx(record.content),
				url: record.url,
			}));
		return { db, headings, pages };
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

async function runSearch(query: string): Promise<Array<SearchPageResult>> {
	const index = await loadIndex();
	const found = await search(index.db, {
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

export interface SearchState {
	results: Array<SearchPageResult>;
	/** `loading` shows only before the first results land. After that, the last results stay up. */
	status: 'error' | 'idle' | 'loading' | 'ready';
}

const IDLE: SearchState = { results: [], status: 'idle' };
const LOADING: SearchState = { results: [], status: 'loading' };
const FAILED: SearchState = { results: [], status: 'error' };

/**
 * Searches the docs as `query` changes, after a short pause. The previous results stay on screen
 * while the next ones load, so typing does not flash the list empty.
 */
export function useDocsSearchResults(query: string): SearchState {
	const trimmed = query.trim();
	const [state, setState] = useState<SearchState>(IDLE);

	useEffect(() => {
		if (trimmed === '') return;
		let isCurrent = true;
		const timer = setTimeout(async () => {
			try {
				const results = await runSearch(trimmed);
				if (isCurrent) setState({ results, status: 'ready' });
			} catch {
				if (isCurrent) setState(FAILED);
			}
		}, DEBOUNCE_MS);
		return () => {
			isCurrent = false;
			clearTimeout(timer);
		};
	}, [trimmed]);

	if (trimmed === '') {
		// Forget the last results, so reopening search never shows the previous query's.
		if (state !== IDLE) setState(IDLE);
		return IDLE;
	}
	return state.status === 'idle' ? LOADING : state;
}
