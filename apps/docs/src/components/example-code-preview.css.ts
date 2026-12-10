import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import {
	COLLAPSED_HIDDEN_ATTRIBUTE,
	COLLAPSED_INDENT_PROPERTY,
} from '../lib/highlighted-source.js';

export const collapsedLineCount = 6;

/** Set inline: how many lines the collapsed view shows. */
export const collapsedLinesVar = '--example-collapsed-lines';

const COPY_INSET = vars.space['8'];
const COPY_SIZE = vars.controlSize['40'];
const COPY_GUTTER = `calc(${COPY_INSET} + ${COPY_SIZE} + ${COPY_INSET})`;

export const root = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.base,
			// Holds the copy button and its insets when the code is one line.
			minBlockSize: COPY_GUTTER,
			position: 'relative',
		},
	},
});

/** Always applied, so the copy gutter reaches code that never collapses. */
export const code = style({});

// A margin, not padding, so scrolled text never sits beneath the copy button.
globalStyle(`${code} > div`, {
	'@layer': {
		components: {
			marginInlineEnd: COPY_GUTTER,
		},
	},
});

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
			// Keeps the toggle, not a clipped line, as the scroll anchor.
			overflowAnchor: 'none',
		},
	},
});

export const fadesAtEnd = style({});

globalStyle(`${collapsible}:not(${expanded}) pre > code`, {
	'@layer': {
		components: {
			marginInlineStart: `calc(var(${COLLAPSED_INDENT_PROPERTY}, 0) * -1ch)`,
		},
	},
});

globalStyle(`${collapsible}:not(${expanded}) [${COLLAPSED_HIDDEN_ATTRIBUTE}]`, {
	'@layer': {
		components: {
			display: 'none',
		},
	},
});

// Animating the rows from `0fr` to `1fr` avoids measuring the content. `clip`, unlike `hidden`, is
// not a scroll container, so keyboard scrolling cannot reveal clipped lines.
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

// The mask sits on the `pre`, so the scroll region's focus ring stays outside the fade.
globalStyle(`${fadesAtEnd}:not(${expanded}) pre`, {
	'@layer': {
		components: {
			maskImage: 'linear-gradient(to bottom, #000 0%, #000 60%, transparent 100%)',
		},
	},
});

/** Room under the code for the toggle, which floats over this strip and the faded last lines. */
export const rootWithToggle = style({
	'@layer': {
		components: {
			paddingBlockEnd: vars.space['48'],
		},
	},
});

export const toggleAnchor = style({
	'@layer': {
		components: {
			display: 'flex',
			insetBlockEnd: vars.space['8'],
			insetInline: 0,
			justifyContent: 'center',
			// Let selection and scrolling through the empty sides.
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
