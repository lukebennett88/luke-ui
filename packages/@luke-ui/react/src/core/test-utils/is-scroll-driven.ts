/** Whether `animation` follows a scroll timeline, such as ScrollFade's edge fades, not the clock. */
export function isScrollDriven(animation: Animation): boolean {
	return animation.timeline !== null && !(animation.timeline instanceof DocumentTimeline);
}
