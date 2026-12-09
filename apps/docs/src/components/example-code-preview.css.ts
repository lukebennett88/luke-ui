import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';

export const collapsedLineCount = 6;

/** Set inline: how many lines the collapsed view shows. A short body shows all of itself. */
export const collapsedLinesVar = '--example-collapsed-lines';

/** The copy button's inset from the panel's top and end edges: equal on both. */
const COPY_INSET = vars.space['8'];
/** The IconButton's normal size, the default `medium`. */
const COPY_SIZE = vars.controlSize['40'];
const COPY_GUTTER = `calc(${COPY_INSET} + ${COPY_SIZE} + ${COPY_INSET})`;

export const root = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.base,
			// A one-line example still holds the copy button and its insets.
			minBlockSize: COPY_GUTTER,
			position: 'relative',
		},
	},
});

/** The code figure. Always applied, so the gutter below reaches short, uncollapsible code too. */
export const code = style({});

// A margin, not padding, so scrolled text never sits beneath the copy button. The scrollport ends
// where the button's column begins, and the panel's surface continues behind it.
globalStyle(`${code} > div`, {
	'@layer': {
		components: {
			marginInlineEnd: COPY_GUTTER,
		},
	},
});

/** Top-right corner of the code panel, the same distance from the top edge as from the end edge. */
export const copyAnchor = style({
	'@layer': {
		components: {
			insetBlockStart: COPY_INSET,
			insetInlineEnd: COPY_INSET,
			position: 'absolute',
			zIndex: 1,
		},
	},
});

export const expanded = style({});

export const collapsible = style({
	'@layer': {
		components: {
			// Collapsing clips lines the browser could otherwise anchor scrolling to. Opting the block
			// out makes the toggle below it the anchor, so the toggle stays put.
			overflowAnchor: 'none',
		},
	},
});

export const fadesAtEnd = style({});

export const dedented = style({});

// The hidden `export default` wrapper indents the body one level, which is two columns wide.
// Pull the visible lines back to the viewport's edge.
globalStyle(`${dedented}:not(${expanded}) pre > code`, {
	'@layer': {
		components: {
			marginInlineStart: '-2ch',
		},
	},
});

// Scaffolding the collapsed view leaves out. Expanding shows the whole source, imports included.
globalStyle(`${collapsible}:not(${expanded}) [data-preamble]`, {
	'@layer': {
		components: {
			display: 'none',
		},
	},
});

// Animating rows between `0fr` and `1fr` reaches the content height without measuring it. The
// `pre` is the grid so its clip edge moves with the animated height. `clip`, unlike `hidden`, is
// not a scroll container, so keyboard scrolling and find-in-page cannot reveal clipped lines.
globalStyle(`${collapsible} pre`, {
	'@layer': {
		components: {
			display: 'grid',
			gridTemplateRows: '0fr',
			minBlockSize: `calc(${vars.font.label.lineHeight} * var(${collapsedLinesVar}, ${collapsedLineCount}))`,
			overflowY: 'clip',
			transition: `grid-template-rows ${vars.motion.enter.duration} ${vars.motion.enter.easing}`,
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
			},
		},
	},
});

globalStyle(`${collapsible}${expanded} pre`, {
	'@layer': {
		components: {
			gridTemplateRows: '1fr',
		},
	},
});

globalStyle(`${collapsible} pre > code`, {
	'@layer': {
		components: {
			minBlockSize: 0,
		},
	},
});

// Fade only when lines below are clipped. The mask leaves the scroll region's focus ring outside
// the text fade.
globalStyle(`${fadesAtEnd}:not(${expanded}) pre`, {
	'@layer': {
		components: {
			maskImage: 'linear-gradient(to bottom, #000 0%, #000 60%, transparent 100%)',
		},
	},
});

/**
 * Room under the code for the toggle, as the old "Expand code" button had. It floats over this
 * strip and the faded last lines above it, with no bar or border of its own.
 */
export const rootWithToggle = style({
	'@layer': {
		components: {
			paddingBlockEnd: vars.space['48'],
		},
	},
});

/** Centred on the code's inline axis, a fixed distance above the block end. */
export const toggleAnchor = style({
	'@layer': {
		components: {
			display: 'flex',
			insetBlockEnd: vars.space['8'],
			insetInline: 0,
			justifyContent: 'center',
			// Let the code's text selection and scrolling through the empty sides.
			pointerEvents: 'none',
			position: 'absolute',
			zIndex: 1,
		},
	},
});

globalStyle(`${toggleAnchor} > *`, {
	'@layer': {
		components: {
			pointerEvents: 'auto',
		},
	},
});

export const toggleIcon = style({
	'@layer': {
		components: {
			transition: `transform ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
			},
		},
	},
});

export const toggleIconExpanded = style({
	'@layer': {
		components: {
			transform: 'rotate(180deg)',
		},
	},
});
