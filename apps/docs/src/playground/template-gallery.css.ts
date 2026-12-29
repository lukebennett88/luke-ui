import { breakpoints, vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import {
	interactionStateBackgroundImage,
	interactionStateTransitionProperty,
} from '../components/interaction-state.js';
import { globalStyle, style } from '../styles/layered-style.js';

const wide = `(inline-size >= ${breakpoints.bp640}px)`;
/** Matches the height where Luke UI's own `Dialog` scrolls as a whole instead of its body. */
const short = '(height < 30rem)';

const gutter = {
	paddingInline: vars.space['16'],
	'@container': { [wide]: { paddingInline: vars.space['24'] } },
} as const;

/** A fixed block size, so the dialog keeps its shape while a search narrows the results. */
export const surface = style({
	blockSize: '56rem',
	inlineSize: '72rem',
});

export const content = style({
	display: 'flex',
	flexDirection: 'column',
	flexGrow: 1,
	minBlockSize: 0,
	padding: 0,
	'@media': {
		[short]: { flexShrink: 0 },
	},
});

export const header = style({
	...gutter,
	borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	flexShrink: 0,
	paddingBlockEnd: vars.space['16'],
	paddingBlockStart: vars.space['24'],
});

export const filters = style({
	display: 'grid',
	gap: vars.space['12'],
	'@container': {
		[wide]: {
			alignItems: 'center',
			columnGap: vars.space['16'],
			gridTemplateColumns: '16rem minmax(0, 1fr)',
		},
	},
});

/** Keeps the toggles' focus rings inside the clipped scrollport without moving them. */
export const categories = style({
	margin: `calc(${vars.space['4']} * -1)`,
	padding: vars.space['4'],
});

/** The categories scroll instead of shrinking into each other. */
globalStyle(`${categories} button`, {
	flexShrink: 0,
});

export const results = style({
	...gutter,
	display: 'flex',
	flexDirection: 'column',
	flexGrow: 1,
	gap: vars.space['40'],
	minBlockSize: 0,
	outline: 'none',
	overflowY: 'auto',
	overscrollBehavior: 'contain',
	paddingBlock: vars.space['24'],
	// Room for the section heading above a card that the keyboard scrolls to.
	scrollPaddingBlock: vars.space['48'],
	'@media': {
		[short]: { overflowY: 'visible' },
	},
});

export const section = style({
	display: 'grid',
	gap: vars.space['16'],
	gridTemplateColumns: 'repeat(auto-fill, minmax(min(17rem, 100%), 1fr))',
});

export const sectionHeader = style({
	...vars.font.label,
	color: vars.color.foreground.secondary,
	gridColumn: '1 / -1',
});

export const card = style({
	backgroundColor: vars.color.background.surface.base,
	backgroundImage: interactionStateBackgroundImage,
	border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	borderRadius: vars.radius.surface,
	color: vars.color.foreground.primary,
	cursor: 'pointer',
	display: 'flex',
	flexDirection: 'column',
	outline: 'none',
	overflow: 'hidden',
	transition: `${interactionStateTransitionProperty} ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
	selectors: {
		'&[data-hovered]': { ...interactionState('hover') },
		'&[data-pressed]': { ...interactionState('pressed') },
		'&[data-focus-visible]': {
			outline: `2px solid ${vars.color.focus}`,
			outlineOffset: '2px',
		},
	},
	'@media': {
		'(forced-colors: active)': {
			selectors: {
				'&[data-hovered], &[data-focus-visible]': {
					outline: '2px solid Highlight',
					outlineOffset: '2px',
				},
			},
		},
		'(prefers-reduced-motion: reduce)': { transition: 'none' },
	},
});

const MINIATURE_SCALE = 0.4;

export const stage = style({
	backgroundColor: vars.color.background.surface.base,
	blockSize: '12rem',
	borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	flexShrink: 0,
	overflow: 'hidden',
	pointerEvents: 'none',
});

/**
 * Lays the template out at its real size, then scales the result to the stage's width. As a size
 * container, it answers the template's breakpoints with that real width, not the page's.
 */
export const miniature = style({
	containerType: 'inline-size',
	inlineSize: `${100 / MINIATURE_SCALE}%`,
	padding: vars.space['32'],
	scale: String(MINIATURE_SCALE),
	transformOrigin: '0 0',
	selectors: {
		'&:dir(rtl)': { transformOrigin: '100% 0' },
	},
});

export const footer = style({
	...gutter,
	borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	flexShrink: 0,
	paddingBlock: vars.space['12'],
});
