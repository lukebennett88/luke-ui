import { parseSync } from 'oxc-parser';
import type { ExportDefaultDeclaration, Expression } from 'oxc-parser';

/** Columns a tab spans in docs code. It matches `tab-size` in `styles/app.css`. */
const TAB_WIDTH = 2;

const LEADING_WHITESPACE = /^[\t ]*/;

/** The lines of a source that a collapsed example shows. */
export type CollapsedLines = {
	/** Zero-based index of the first visible line. */
	first: number;
	/** Zero-based index of the last visible line, inclusive. */
	last: number;
	/** Columns of leading whitespace that every visible line shares. */
	indent: number;
	/** Columns to hide at the start of the first line, such as `return `. Zero hides nothing. */
	cropStart: number;
	/** Column from which to hide the end of the last line, such as `;`. Null hides nothing. */
	cropEnd: number | null;
};

/**
 * Finds the JSX that the default-exported function returns, as the lines a collapsed example shows.
 *
 * Returns null when the default export does not return JSX, so the collapsed view shows the whole
 * source. The source is parsed with `path`'s extension, so pass a `.tsx` path.
 */
export function findCollapsedLines(path: string, source: string): CollapsedLines | null {
	const { errors, program } = parseSync(path, source, { preserveParens: false });
	if (errors.length > 0) return null;

	const exportDefault = program.body.find(
		(statement): statement is ExportDefaultDeclaration =>
			statement.type === 'ExportDefaultDeclaration',
	);
	if (!exportDefault) return null;

	const jsx = returnedJsx(exportDefault.declaration);
	if (!jsx) return null;

	const sourceLines = source.split('\n');
	const first = lineIndexAt(source, jsx.start);
	const last = lineIndexAt(source, jsx.end - 1);
	const startColumn = jsx.start - lineOffset(sourceLines, first);
	const endColumn = jsx.end - lineOffset(sourceLines, last);

	const hasStartCode = (sourceLines[first] ?? '').slice(0, startColumn).trim() !== '';
	const hasEndCode = (sourceLines[last] ?? '').slice(endColumn).trim() !== '';
	return {
		cropEnd: hasEndCode ? endColumn : null,
		cropStart: hasStartCode ? startColumn : 0,
		first,
		// Cropped text takes its line's indentation with it, so nothing is left to pull back.
		indent: hasStartCode ? 0 : sharedIndent(sourceLines.slice(first, last + 1)),
		last,
	};
}

/** The JSX an arrow function or function returns, or null for any other default export. */
function returnedJsx(declaration: ExportDefaultDeclaration['declaration']): Expression | null {
	if (
		declaration.type !== 'ArrowFunctionExpression' &&
		declaration.type !== 'FunctionExpression' &&
		declaration.type !== 'FunctionDeclaration'
	) {
		return null;
	}

	const { body } = declaration;
	if (!body) return null;
	if (body.type !== 'BlockStatement') return isJsx(body) ? body : null;

	// A late return is the component's result. Earlier ones are guards.
	const returned = body.body.findLast(
		(statement) => statement.type === 'ReturnStatement',
	)?.argument;
	return returned && isJsx(returned) ? returned : null;
}

function isJsx(node: Expression): boolean {
	return node.type === 'JSXElement' || node.type === 'JSXFragment';
}

function lineIndexAt(source: string, offset: number): number {
	return source.slice(0, offset).split('\n').length - 1;
}

function lineOffset(lines: ReadonlyArray<string>, index: number): number {
	return lines.slice(0, index).reduce((offset, line) => offset + line.length + 1, 0);
}

function sharedIndent(lines: ReadonlyArray<string>): number {
	const widths = lines
		.filter((line) => line.trim() !== '')
		.map((line) => {
			const whitespace = LEADING_WHITESPACE.exec(line)?.[0] ?? '';
			return [...whitespace].reduce((width, char) => width + (char === '\t' ? TAB_WIDTH : 1), 0);
		});
	return widths.length > 0 ? Math.min(...widths) : 0;
}
