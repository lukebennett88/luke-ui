/*
 * Plain-text helpers for the docs search. Fumadocs indexes each page's MDX as Markdown strings, so
 * component lines such as `<ExampleBlock … />`, inline code fences, and whole tables land in the
 * index. The server strips them before indexing, and the dialog strips again before display, so
 * stale or third-party records never show markup. This module imports nothing, so the server index
 * builder and the browser dialog share it.
 */

const CODE_SPAN_PATTERN = /(`[^`]+`)/;
const CODE_SPAN_MARKERS_PATTERN = /^`|`$/g;

/**
 * A JSX element's opening, closing, or self-closing tag: a capitalised component name, or a
 * hyphenated custom element. Attribute values may hold `>` inside quotes or braces. A tag directly
 * after a word character, as in `Promise<Foo>`, is a generic, not JSX. A closing tag has no such
 * ambiguity.
 */
const JSX_TAG_PATTERN =
	/(?:(?<!\w)<|<\/)(?:[A-Z][\w.]*|[a-z][a-z\d]*(?:-[a-z\d]+)+)(?:\s(?:[^>"'{]|"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})*)?\/?>/g;
const HTML_COMMENT_PATTERN = /<!--[\s\S]*?-->/g;
const MDX_COMMENT_PATTERN = /\{\/\*[\s\S]*?\*\/\}/g;
const LINK_PATTERN = /!?\[([^\]]*)\]\([^)]*\)/g;
const STRONG_PATTERN = /(\*\*|__)(?=\S)([\s\S]*?\S)\1/g;
const EMPHASIS_PATTERN = /(?<![\w*])\*(?=\S)([^*]*?\S)\*(?![\w*])/g;
const BLOCK_MARKER_PATTERN = /^\s{0,3}(?:#{1,6}\s+|>\s?|[-*+]\s+|\d+\.\s+)/gm;
const WHITESPACE_PATTERN = /\s+/g;
const TABLE_DELIMITER_PATTERN = /^\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?$/;

/** Joins a table row's cells in a snippet, such as `Do — Use Button for an action.`. */
const TABLE_CELL_SEPARATOR = ' — ';

/**
 * Turns an indexed Markdown or MDX string into the plain text a reader would see. Component tags
 * and comments go, links keep their text, emphasis and code markers go, and what sits inside a code
 * span stays as written, so `` `<label>` `` still reads `<label>`. Returns an empty string for a
 * line that is only a component, such as `<ExampleBlock src="button/basic" />`.
 */
export function stripMdx(value: string): string {
	return (
		value
			.replace(BLOCK_MARKER_PATTERN, '')
			// Before the code-span split, because link text can hold a code span.
			.replace(LINK_PATTERN, '$1')
			.split(CODE_SPAN_PATTERN)
			.map((part, index) => {
				// `split` with one capture group puts the code spans at the odd indexes.
				if (index % 2 === 1) return part.replace(CODE_SPAN_MARKERS_PATTERN, '');
				return part
					.replace(HTML_COMMENT_PATTERN, '')
					.replace(MDX_COMMENT_PATTERN, '')
					.replace(JSX_TAG_PATTERN, '')
					.replace(STRONG_PATTERN, '$2')
					.replace(EMPHASIS_PATTERN, '$1');
			})
			.join('')
			.replace(WHITESPACE_PATTERN, ' ')
			.trim()
	);
}

/**
 * Splits an indexed Markdown table into one plain-text string per body row, or returns `undefined`
 * for text that is not a table. Searching a row, not the whole table, lets a result point at the
 * guidance that matched.
 */
export function tableRowTexts(value: string): Array<string> | undefined {
	const lines = value.trim().split('\n');
	const [, delimiter] = lines;
	if (!lines[0]?.trimStart().startsWith('|') || delimiter === undefined) return undefined;
	if (!TABLE_DELIMITER_PATTERN.test(delimiter.trim())) return undefined;

	return lines
		.slice(2)
		.map((line) =>
			splitTableCells(line)
				.map(stripMdx)
				.filter((cell) => cell !== '')
				.join(TABLE_CELL_SEPARATOR),
		)
		.filter((row) => row !== '');
}

function splitTableCells(line: string): Array<string> {
	const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
	// An escaped pipe belongs to the cell.
	return trimmed.split(/(?<!\\)\|/).map((cell) => cell.replaceAll('\\|', '|'));
}

/** One run of snippet text, flagged when it matches the query. */
export interface SnippetSegment {
	isMatch: boolean;
	text: string;
}

const SNIPPET_LENGTH = 150;
// A match this close to the start leaves the snippet unclipped, so the line begins at the sentence.
const SNIPPET_LEAD = 36;
const ELLIPSIS = '…';

/** The words of a query, lowercased, with empty strings dropped. */
export function queryTerms(query: string): Array<string> {
	return query.toLowerCase().split(WHITESPACE_PATTERN).filter(Boolean);
}

function escapeRegExp(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildMatchPattern(query: string): RegExp | undefined {
	// Longest first, so `button` wins over `but` where both are terms.
	const terms = queryTerms(query).toSorted((a, b) => b.length - a.length);
	if (terms.length === 0) return undefined;
	return new RegExp(terms.map(escapeRegExp).join('|'), 'gi');
}

/**
 * Cuts `text` to a short window around its first match, and flags the matches inside it. The window
 * starts on a word boundary, and an ellipsis marks each clipped end. Text without a match is clipped
 * from the start.
 */
export function createSnippet(
	text: string,
	query: string,
	maxLength = SNIPPET_LENGTH,
): Array<SnippetSegment> {
	const pattern = buildMatchPattern(query);
	const firstMatch = pattern ? text.search(pattern) : -1;

	let start = 0;
	if (firstMatch > SNIPPET_LEAD) {
		start = text.indexOf(' ', firstMatch - SNIPPET_LEAD);
		// No space before the match: start at it.
		start = start === -1 || start > firstMatch ? firstMatch : start + 1;
	}

	let end = Math.min(text.length, start + maxLength);
	if (end < text.length) {
		const lastSpace = text.lastIndexOf(' ', end);
		// Cut on a word unless the match would be lost.
		if (lastSpace > start && (firstMatch === -1 || lastSpace > firstMatch)) end = lastSpace;
	}

	const window = text.slice(start, end);
	const segments = pattern ? splitOnMatches(window, pattern) : [{ isMatch: false, text: window }];
	if (start > 0) segments.unshift({ isMatch: false, text: ELLIPSIS });
	if (end < text.length) segments.push({ isMatch: false, text: ELLIPSIS });
	return segments;
}

/** Flags the matches in a short string, such as a title, without clipping it. */
export function highlightMatches(text: string, query: string): Array<SnippetSegment> {
	const pattern = buildMatchPattern(query);
	return pattern ? splitOnMatches(text, pattern) : [{ isMatch: false, text }];
}

function splitOnMatches(text: string, pattern: RegExp): Array<SnippetSegment> {
	const segments: Array<SnippetSegment> = [];
	let cursor = 0;
	for (const match of text.matchAll(pattern)) {
		if (match.index > cursor)
			segments.push({ isMatch: false, text: text.slice(cursor, match.index) });
		segments.push({ isMatch: true, text: match[0] });
		cursor = match.index + match[0].length;
	}
	if (cursor < text.length) segments.push({ isMatch: false, text: text.slice(cursor) });
	return segments;
}
