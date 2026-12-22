import { vars } from '@luke-ui/react/theme';
import {
	COLLAPSED_HIDDEN_ATTRIBUTE,
	COLLAPSED_INDENT_PROPERTY,
} from '../lib/highlighted-source.js';
import { globalStyle, style } from '../styles/layered-style.js';

export const collapsedLineCount = 6;

/** Set inline: how many lines the collapsed view shows. */
export const collapsedLinesVar = '--example-collapsed-lines';

const COPY_INSET = vars.space['8'];
const COPY_SIZE = vars.controlSize['40'];
const COPY_GUTTER = `calc(${COPY_INSET} + ${COPY_SIZE} + ${COPY_INSET})`;

export const root = style({
	backgroundColor: vars.color.background.surface.base,
	// Holds the copy button and its insets when the code is one line.
	minBlockSize: COPY_GUTTER,
	position: 'relative',
});

/** Always applied, so the copy gutter reaches code that never collapses. */
export const code = style({});

// A margin, not padding, so scrolled text never sits beneath the copy button.
globalStyle(`${code} > div`, {
	marginInlineEnd: COPY_GUTTER,
});

export const copyAnchor = style({
	insetBlockStart: COPY_INSET,
	insetInlineEnd: COPY_INSET,
	position: 'absolute',
	zIndex: 1,
});

export const expanded = style({});

export const collapsible = style({
	// Keeps the toggle, not a clipped line, as the scroll anchor.
	overflowAnchor: 'none',
});

export const fadesAtEnd = style({});

globalStyle(`${collapsible}:not(${expanded}) pre > code`, {
	marginInlineStart: `calc(var(${COLLAPSED_INDENT_PROPERTY}, 0) * -1ch)`,
});

globalStyle(`${collapsible}:not(${expanded}) [${COLLAPSED_HIDDEN_ATTRIBUTE}]`, {
	display: 'none',
});

// Animating the rows from `0fr` to `1fr` avoids measuring the content. `clip`, unlike `hidden`, is
// not a scroll container, so keyboard scrolling cannot reveal clipped lines.
globalStyle(`${collapsible} pre`, {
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
});

globalStyle(`${collapsible}${expanded} pre`, {
	gridTemplateRows: '1fr',
});

globalStyle(`${collapsible} pre > code`, {
	minBlockSize: 0,
});

// The mask sits on the `pre`, so the scroll region's focus ring stays outside the fade.
globalStyle(`${fadesAtEnd}:not(${expanded}) pre`, {
	maskImage: 'linear-gradient(to bottom, #000 0%, #000 60%, transparent 100%)',
});

/** Room under the code for the toggle, which floats over this strip. */
export const rootWithToggle = style({
	paddingBlockEnd: vars.space['48'],
});

export const toggleAnchor = style({
	display: 'flex',
	insetBlockEnd: vars.space['8'],
	insetInline: 0,
	justifyContent: 'center',
	// Let selection and scrolling through the empty sides.
	pointerEvents: 'none',
	position: 'absolute',
	zIndex: 1,
});

globalStyle(`${toggleAnchor} > *`, {
	pointerEvents: 'auto',
});

export const toggleIcon = style({
	transition: `transform ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			transition: 'none',
		},
	},
});

export const toggleIconExpanded = style({
	transform: 'rotate(180deg)',
});
