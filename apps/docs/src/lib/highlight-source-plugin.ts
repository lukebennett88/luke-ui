import { canRunInPlayground } from '@luke-ui/playground-core/specifiers';
import { readFile } from 'node:fs/promises';
import { createHighlighterCore } from 'shiki/core';
// These Shiki entry points load only the core, TSX grammar, and selected themes.
import type { HighlighterCore, ShikiTransformer } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import tsx from 'shiki/langs/tsx.mjs';
import type { Plugin } from 'vite-plus';
import { encodeDocsPlaygroundHash } from '../playground/docs-playground-hash.js';
import { docsPlaygroundSpecifiers } from '../playground/docs-playground-specifiers.js';
import { findCollapsedLines } from './collapsed-source.js';
import type { CollapsedLines } from './collapsed-source.js';
import { COLLAPSED_HIDDEN_ATTRIBUTE, COLLAPSED_INDENT_PROPERTY } from './highlighted-source.js';
import type { HighlightedSource } from './highlighted-source.js';
import { SHIKI_THEME_REGISTRATIONS, SHIKI_THEMES } from './shiki-theme.js';

type ElementContent = Parameters<NonNullable<ShikiTransformer['span']>>[0]['children'][number];

const HIGHLIGHT_QUERY = '?highlight';

// Vanilla Extract compiles any ID whose path ends in `.css.ts`, whatever its query, so the resolved
// ID carries the file path in its query instead.
const RESOLVED_ID_PREFIX = '\0docs-highlight?file=';

/**
 * Converts a `?highlight` TSX import into a {@link HighlightedSource} module.
 *
 * The module watches its source file, so Vite invalidates it when the file changes.
 */
export function highlightSourcePlugin(): Plugin {
	// One highlighter serves all source modules in each build environment.
	let highlighter: Promise<HighlighterCore> | undefined;

	return {
		enforce: 'pre',
		async resolveId(source, importer, options) {
			if (!source.endsWith(HIGHLIGHT_QUERY)) return null;

			const resolved = await this.resolve(source.slice(0, -HIGHLIGHT_QUERY.length), importer, {
				...options,
				skipSelf: true,
			});
			return resolved ? `${RESOLVED_ID_PREFIX}${resolved.id}` : null;
		},
		async load(id) {
			if (!id.startsWith(RESOLVED_ID_PREFIX)) return null;

			highlighter ??= createHighlighterCore({
				engine: createJavaScriptRegexEngine(),
				langs: [tsx],
				themes: SHIKI_THEME_REGISTRATIONS,
			});

			const path = id.slice(RESOLVED_ID_PREFIX.length);
			this.addWatchFile(path);
			const source = (await readFile(path, 'utf8')).trim();

			const collapsed = findCollapsedLines(path, source);
			const highlighted: HighlightedSource = {
				collapsedLineCount: collapsed
					? collapsed.last - collapsed.first + 1
					: source.split('\n').length,
				html: (await highlighter).codeToHtml(source, {
					defaultColor: false,
					lang: 'tsx',
					themes: SHIKI_THEMES,
					transformers: [unwrapPre(path, collapsed), hideCollapsedCode(collapsed)],
				}),
				playgroundHash: canRunInPlayground(source, docsPlaygroundSpecifiers())
					? encodeDocsPlaygroundHash(source)
					: null,
				source,
			};

			return `export default ${JSON.stringify(highlighted)};\n`;
		},
		name: 'docs-highlight-source',
	};
}

/**
 * Docs CodeBlock owns the outer `<pre>`, so this emits the `<code>` element. The `<code>` element
 * retains Shiki's theme properties and carries the collapsed indent.
 */
function unwrapPre(path: string, collapsed: CollapsedLines | null): ShikiTransformer {
	return {
		name: 'docs:unwrap-pre',
		root(root) {
			const pre = root.children[0];
			if (pre?.type !== 'element') throw new Error(`No <pre> highlighting ${path}`);
			const code = pre.children[0];
			if (code?.type !== 'element') throw new Error(`No <code> highlighting ${path}`);

			code.properties.style = [
				pre.properties.style,
				code.properties.style,
				collapsed && `${COLLAPSED_INDENT_PROPERTY}:${collapsed.indent}`,
			]
				.filter(Boolean)
				.join(';');
			root.children = [code];
		},
	};
}

/** Marks the lines and text outside the collapsed JSX, which the collapsed view hides. */
function hideCollapsedCode(collapsed: CollapsedLines | null): ShikiTransformer {
	return {
		line(node, lineNumber) {
			const index = lineNumber - 1;
			if (collapsed && (index < collapsed.first || index > collapsed.last)) {
				node.properties[COLLAPSED_HIDDEN_ATTRIBUTE] = '';
			}
		},
		name: 'docs:hide-collapsed-code',
		span(node, lineNumber, column, _line, token) {
			if (!collapsed) return;
			const index = lineNumber - 1;
			// The columns of this token that survive, as offsets into its text. A token can start before
			// the JSX and end inside it, such as ` <`.
			const keepFrom = index === collapsed.first ? collapsed.cropStart - column : 0;
			const keepTo =
				index === collapsed.last && collapsed.cropEnd !== null
					? collapsed.cropEnd - column
					: token.content.length;
			const start = Math.min(Math.max(keepFrom, 0), token.content.length);
			const end = Math.max(Math.min(keepTo, token.content.length), start);
			if (start === 0 && end === token.content.length) return;
			if (start === end) {
				node.properties[COLLAPSED_HIDDEN_ATTRIBUTE] = '';
				return;
			}

			const parts: Array<[text: string, isHidden: boolean]> = [
				[token.content.slice(0, start), true],
				[token.content.slice(start, end), false],
				[token.content.slice(end), true],
			];
			node.children = parts
				.filter(([text]) => text !== '')
				.map(([text, isHidden]) => (isHidden ? hiddenText(text) : textNode(text)));
		},
	};
}

/** Text the collapsed view hides, inside a token that is otherwise visible. */
function hiddenText(value: string): ElementContent {
	return {
		children: [textNode(value)],
		properties: { [COLLAPSED_HIDDEN_ATTRIBUTE]: '' },
		tagName: 'span',
		type: 'element',
	};
}

function textNode(value: string): ElementContent {
	return { type: 'text', value };
}
