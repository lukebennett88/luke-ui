/**
 * For controls that answer a press themselves, with a pressed state or by opening an overlay: no
 * double-tap zoom delay and no second, unthemed tap highlight.
 */
export const pressFeedback = {
	touchAction: 'manipulation',
	WebkitTapHighlightColor: 'transparent',
} as const;

/**
 * For a control whose label is not content to copy: a touch that holds it selects no text and opens
 * no callout. Not for links, whose text is content and whose callout opens or copies the link.
 */
export const unselectableLabel = {
	userSelect: 'none',
	WebkitTouchCallout: 'none',
	WebkitUserSelect: 'none',
} as const;
