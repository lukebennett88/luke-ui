/**
 * For controls that answer a press themselves, with a pressed state or by opening an overlay: no
 * double-tap zoom delay, no second, unthemed tap highlight, and no text selection or callout when a
 * touch holds the control. A control's label is not content to copy.
 */
export const pressFeedback = {
	touchAction: 'manipulation',
	userSelect: 'none',
	WebkitTapHighlightColor: 'transparent',
	WebkitTouchCallout: 'none',
	WebkitUserSelect: 'none',
} as const;
