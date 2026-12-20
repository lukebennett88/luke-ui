/**
 * For controls that answer a press themselves, with a pressed state or by opening an overlay. It
 * removes the double-tap zoom delay and the browser's own unthemed tap highlight. A touch that holds
 * the control selects no text and opens no callout, because a control's label is not content to
 * copy.
 */
export const pressFeedback = {
	touchAction: 'manipulation',
	userSelect: 'none',
	WebkitTapHighlightColor: 'transparent',
	WebkitTouchCallout: 'none',
	WebkitUserSelect: 'none',
} as const;
