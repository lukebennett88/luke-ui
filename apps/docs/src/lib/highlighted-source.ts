/**
 * The build-time highlight plugin exports this value for a `?highlight` TSX import.
 */
export type HighlightedSource = {
	/**
	 * How many lines a collapsed example shows: the default export's returned JSX, or every line when
	 * the source has no such JSX.
	 */
	collapsedLineCount: number;
	/** Shiki markup for the `<code>` element; docs `CodeBlock` owns the outer `<pre>`. */
	html: string;
	/** URL hash that opens this source in the playground, or null when it cannot run there. */
	playgroundHash: string | null;
	/** Exact original source for clipboard copy. */
	source: string;
};

/** Set on each line of `html` that a collapsed example hides. */
export const COLLAPSED_HIDDEN_ATTRIBUTE = 'data-collapsed-hidden';

/** Set on the `<code>` element in `html`: columns to pull collapsed lines back to the edge. */
export const COLLAPSED_INDENT_PROPERTY = '--code-collapsed-indent';
