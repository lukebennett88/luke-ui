import { breakpoints, vars } from '@luke-ui/react/theme';
import { globalStyle, keyframes, style } from '@vanilla-extract/css';
import { appVars } from '../styles/app-tokens.css.js';
import { focusRing, PHONE, REDUCED_MOTION } from '../styles/style-rules.js';

export const app = style({
	fontFamily: vars.font.label.fontFamily,
	fontSize: vars.font.label.fontSize,
	lineHeight: vars.font.label.lineHeight,
	minBlockSize: '100dvh',
});

// Keep the header and sidebar aligned when a short inspector replaces the longer overview.
globalStyle(`html:has(.${app})`, { scrollbarGutter: 'stable' });

export const status = style({
	alignItems: 'center',
	display: 'inline-flex',
	gap: vars.space['4'],
	whiteSpace: 'nowrap',
});

export const reviewButton = style({ flexShrink: 0 });

export const main = style({
	paddingBlock: 'clamp(22px, 2vw, 32px) 64px',
	paddingInline: 'clamp(15px, 2.75vw, 40px)',
	'@container': {
		[PHONE]: { paddingBlockEnd: vars.space['32'] },
	},
});

export const overviewTitle = style({
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
});

export const overviewLink = style({
	alignItems: 'center',
	color: vars.color.foreground.accent.rest,
	display: 'inline-flex',
	fontSize: vars.font.caption.fontSize,
	fontWeight: vars.font.weight.label,
	gap: vars.space['8'],
	textDecoration: 'none',
	selectors: {
		'&:focus-visible': focusRing('2px'),
		'&:hover': { textDecoration: 'underline' },
	},
});

/** Box has no per-corner radius, so the tool bar rounds the frame's top corners itself. */
export const inspectorTools = style({
	borderStartEndRadius: vars.radius.surface,
	borderStartStartRadius: vars.radius.surface,
});

export const segmented = style({
	background: vars.color.background.neutral.subtle,
	borderRadius: vars.radius.control,
	display: 'grid',
	gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
	padding: '2px',
	position: 'relative',
	selectors: {
		'&::before': {
			background: vars.color.background.accent.subtle,
			borderRadius: vars.radius.control,
			content: '""',
			insetBlock: '2px',
			insetInlineStart: '2px',
			inlineSize: 'calc((100% - 4px) / 2)',
			position: 'absolute',
		},
		'&[data-full]::before': { transform: 'translateX(100%)' },
	},
	'@media': {
		'(prefers-reduced-motion: no-preference)': {
			selectors: {
				'&[data-motion]::before': { transition: 'transform 160ms cubic-bezier(0.77, 0, 0.175, 1)' },
			},
		},
	},
});

export const segment = style({
	position: 'relative',
	selectors: {
		'&[aria-pressed="true"]': {
			background: 'transparent',
			color: vars.color.foreground.accent.rest,
		},
		'&:focus-visible': focusRing('-2px'),
	},
});

export const toggle = style({
	selectors: {
		'&[aria-pressed="true"]': {
			background: vars.color.background.accent.subtle,
			boxShadow: `inset 0 0 0 1px ${vars.color.foreground.accent.rest}`,
			color: vars.color.foreground.accent.rest,
		},
		'&:focus-visible': focusRing('-2px'),
	},
});

export const regionPosition = style({
	minInlineSize: '13ch',
	whiteSpace: 'nowrap',
});

export const zoomControl = style({
	fontVariantNumeric: 'tabular-nums',
	minInlineSize: '5ch',
});

export const flagAction = style({ minInlineSize: '8rem' });

export const captureStateMark = style({
	alignItems: 'center',
	blockSize: '14px',
	border: '1px dashed currentColor',
	borderRadius: '50%',
	boxSizing: 'border-box',
	color: vars.color.foreground.secondary,
	display: 'inline-flex',
	flexShrink: 0,
	inlineSize: '14px',
	justifyContent: 'center',
	selectors: {
		'&[data-state="unseen"]': { color: vars.color.border.control.rest },
		'&[data-state="seen"]': { border: 'none', color: vars.color.foreground.success.rest },
		'&[data-state="flagged"]': { border: 'none', color: vars.color.foreground.warning.rest },
		'&[data-state="changed"]': {
			borderStyle: 'solid',
			color: vars.color.foreground.warning.rest,
		},
	},
});

const rise = keyframes({ from: { opacity: 0, translate: '0 12px' } });

export const toast = style({
	animation: `${rise} 180ms cubic-bezier(0.16, 1, 0.3, 1)`,
	bottom: `calc(${vars.space['16']} + env(safe-area-inset-bottom))`,
	maxInlineSize: `calc(100vw - ${vars.space['32']})`,
	paddingBlock: '6px',
	paddingInlineEnd: '6px',
	zIndex: 40,
	'@media': { [REDUCED_MOTION]: { animation: 'none' } },
});

export const reviewError = style({
	insetBlockStart: `calc(${appVars.topBarHeight} + ${vars.space['8']})`,
	maxInlineSize: 'calc(100vw - 32px)',
	zIndex: 50,
});

export const messagePanel = style({
	borderStartStartRadius: vars.radius.surface,
	marginInlineStart: vars.space['16'],
	minBlockSize: `calc(100dvh - ${appVars.topBarHeight})`,
	'@container': {
		[`(inline-size >= ${breakpoints.bp768}px)`]: { marginInlineStart: vars.space['24'] },
	},
});

export const message = style({
	boxSizing: 'border-box',
	marginInline: 'auto',
	maxInlineSize: '56rem',
});
