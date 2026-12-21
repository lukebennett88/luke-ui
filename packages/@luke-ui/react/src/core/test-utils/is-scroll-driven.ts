/**
 * Whether `animation` follows a scroll or view timeline instead of the document clock. Its progress
 * is the scroll position, so it never finishes on its own. A visual capture must leave it alone:
 * `finish()` jumps it to the end of its scroll range, and a zero `animation-duration` collapses its
 * range to the end state.
 */
export function isScrollDriven(animation: Animation): boolean {
	return animation.timeline !== null && !(animation.timeline instanceof DocumentTimeline);
}
