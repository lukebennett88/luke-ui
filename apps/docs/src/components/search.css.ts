import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import type { ComplexStyleRule } from '@vanilla-extract/css';
import { overlayMotion } from '../lib/overlay-motion.js';

const panelResultsEnter = `max-block-size ${vars.motion.enter.duration} ${vars.motion.enter.easing}, opacity ${vars.motion.enter.duration} ${vars.motion.enter.easing}`;
const panelResultsExit = `max-block-size ${vars.motion.exit.duration} ${vars.motion.exit.easing}, opacity ${vars.motion.exit.duration} ${vars.motion.exit.easing}`;

const reducedMotionNoTransition = {
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			transition: 'none',
		},
	},
} as const satisfies ComplexStyleRule;

export const overlay = style({
	'@layer': {
		components: {
			...overlayMotion({
				hidden: { opacity: 0 },
				properties: ['opacity'],
				rule: {
					backgroundColor: vars.color.background.backdrop,
					inset: 0,
					position: 'fixed',
					zIndex: 100,
					selectors: { '&[data-exiting]': { pointerEvents: 'none' } },
				},
			}),
		},
	},
});

export const modalPassThrough = style({
	'@layer': {
		components: {
			backgroundColor: 'transparent',
			border: 'none',
			boxShadow: 'none',
			maxInlineSize: 'none',
			outline: 'none',
			overflow: 'visible',
			padding: 0,
		},
	},
});

export const panel = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			display: 'flex',
			flexDirection: 'column',
			inlineSize: `min(38rem, 100% - 2 * ${vars.space['16']})`,
			insetBlockStart: 'min(15dvh, 8rem)',
			insetInline: 0,
			marginInline: 'auto',
			maxBlockSize: 'none',
			overflow: 'visible',
			position: 'fixed',
			zIndex: 101,
		},
	},
});

export const panelFieldShell = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.raised,
			borderColor: vars.color.border.decorative,
			borderRadius: vars.radius.surface,
			borderStyle: 'solid',
			borderWidth: '1px',
			boxShadow: vars.shadow.floating,
			display: 'flex',
			flexDirection: 'column',
			inlineSize: '100%',
			maxBlockSize: 'min(70dvh, 40rem)',
			minBlockSize: 0,
			overflow: 'hidden',
		},
	},
});

export const panelResultsRegion = style({
	'@layer': {
		components: {
			borderBlockStartColor: vars.color.border.decorative,
			borderBlockStartStyle: 'solid',
			borderBlockStartWidth: '1px',
			display: 'flex',
			flexDirection: 'column',
			maxBlockSize: 'min(calc(70dvh - 3rem), 36rem)',
			minBlockSize: 0,
			opacity: 1,
			overflow: 'hidden',
			paddingBlockEnd: vars.space['8'],
			transition: panelResultsEnter,
			...reducedMotionNoTransition,
		},
	},
});

// `data-entering` / `data-exiting` live on the React Aria overlay, not the plain panel div.
globalStyle(`${overlay}[data-entering] ${panelResultsRegion}`, {
	maxBlockSize: 0,
	opacity: 0,
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			maxBlockSize: 'min(calc(70dvh - 3rem), 36rem)',
			opacity: 1,
			transition: 'none',
		},
	},
});

globalStyle(`${overlay}[data-exiting] ${panelResultsRegion}`, {
	maxBlockSize: 0,
	opacity: 0,
	transition: panelResultsExit,
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			opacity: 1,
			transition: 'none',
		},
	},
});

export const autocomplete = style({
	'@layer': {
		components: {
			display: 'flex',
			flex: 1,
			flexDirection: 'column',
			minBlockSize: 0,
		},
	},
});

export const dialog = style({
	'@layer': {
		components: {
			display: 'flex',
			flex: 1,
			flexDirection: 'column',
			maxBlockSize: 'inherit',
			minBlockSize: 0,
			outline: 'none',
		},
	},
});

export const inputRow = style({
	'@layer': {
		components: {
			alignItems: 'center',
			columnGap: vars.space['12'],
			display: 'flex',
			flexShrink: 0,
			paddingBlock: vars.space['8'],
			paddingInline: vars.space['16'],
			selectors: {
				// One focus indicator, drawn on the row's lower edge: a ring around a field inside a ring
				// around the panel reads as two.
				'&:has(input:focus-visible)': {
					boxShadow: `inset 0 -2px 0 0 ${vars.color.focus}`,
				},
			},
		},
	},
});

export const field = style({
	'@layer': {
		components: {
			alignItems: 'center',
			columnGap: vars.space['12'],
			display: 'flex',
			flex: 1,
			minBlockSize: vars.controlSize['40'],
			minInlineSize: 0,
		},
	},
});

export const searchIcon = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			flexShrink: 0,
		},
	},
});

export const input = style({
	'@layer': {
		components: {
			appearance: 'none',
			backgroundColor: 'transparent',
			border: 'none',
			color: vars.color.foreground.primary,
			flex: 1,
			fontFamily: 'inherit',
			// 16px also keeps iOS Safari from zooming the page into a focused input.
			fontSize: vars.font.body.fontSize,
			minInlineSize: 0,
			outline: 'none',
			padding: 0,
			selectors: {
				'&::placeholder': {
					color: vars.color.foreground.secondary,
				},
				// Hide the native WebKit clear button so the ESC keycap is the only close control.
				'&::-webkit-search-cancel-button': {
					appearance: 'none',
				},
			},
		},
	},
});

export const close = style({
	'@layer': {
		components: {
			flexShrink: 0,
		},
	},
});

export const results = style({
	'@layer': {
		components: {
			display: 'flex',
			flex: 1,
			flexDirection: 'column',
			gap: vars.space['4'],
			minBlockSize: 0,
			overflowY: 'auto',
			padding: vars.space['8'],
			scrollPaddingBlock: vars.space['8'],
			selectors: {
				'&:empty': {
					padding: 0,
				},
			},
		},
	},
});

// The status line is a live region. With results showing, the list says everything, so only
// assistive technology reads the count.
export const statusHidden = style({
	'@layer': {
		components: {
			blockSize: '1px',
			clipPath: 'inset(50%)',
			inlineSize: '1px',
			margin: '-1px',
			overflow: 'hidden',
			padding: 0,
			position: 'absolute',
			whiteSpace: 'nowrap',
		},
	},
});

export const result = style({
	'@layer': {
		components: {
			alignItems: 'baseline',
			borderRadius: vars.radius.control,
			color: vars.color.foreground.primary,
			columnGap: vars.space['8'],
			display: 'flex',
			fontSize: vars.font.label.fontSize,
			lineHeight: vars.font.label.lineHeight,
			outline: 'none',
			paddingBlock: vars.space['8'],
			paddingInline: vars.space['12'],
			textDecoration: 'none',
			selectors: {
				'&[data-hovered], &[data-focused]': {
					backgroundColor: vars.color.background.neutral.subtle,
				},
				'&[data-focus-visible]': {
					outlineColor: vars.color.focus,
					outlineOffset: '-2px',
					outlineStyle: 'solid',
					outlineWidth: '2px',
				},
			},
		},
	},
});

// A page's rows sit together, with a gap above each page after the first.
export const pageResult = style({
	'@layer': {
		components: {
			justifyContent: 'space-between',
			marginBlockStart: vars.space['8'],
			selectors: {
				'&:first-child': {
					marginBlockStart: 0,
				},
			},
		},
	},
});

export const hitResult = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			// Lines the hit's text up under the page title, past the row padding.
			paddingInlineStart: vars.space['24'],
		},
	},
});

export const pageTitle = style({
	'@layer': {
		components: {
			fontWeight: vars.font.weight.emphasis,
			minInlineSize: 0,
		},
	},
});

export const breadcrumbs = style({
	'@layer': {
		components: {
			alignItems: 'center',
			color: vars.color.foreground.secondary,
			columnGap: vars.space['4'],
			display: 'inline-flex',
			flexShrink: 0,
			fontSize: vars.font.caption.fontSize,
			lineHeight: vars.font.caption.lineHeight,
		},
	},
});

export const breadcrumb = style({
	'@layer': {
		components: {
			alignItems: 'center',
			columnGap: vars.space['4'],
			display: 'inline-flex',
		},
	},
});

export const breadcrumbChevron = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			flexShrink: 0,
		},
	},
});

export const headingHash = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			flexShrink: 0,
			fontWeight: vars.font.weight.emphasis,
		},
	},
});

export const hitTitle = style({
	'@layer': {
		components: {
			minInlineSize: 0,
		},
	},
});

export const hitText = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['4'],
			minInlineSize: 0,
		},
	},
});

export const hitSection = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			fontWeight: vars.font.weight.label,
		},
	},
});

// Two lines at most, so a long paragraph is a snippet, not a block.
export const snippet = style({
	'@layer': {
		components: {
			WebkitBoxOrient: 'vertical',
			WebkitLineClamp: 2,
			display: '-webkit-box',
			overflow: 'hidden',
			overflowWrap: 'anywhere',
		},
	},
});

export const highlight = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.accent.subtle,
			borderRadius: vars.radius.detail,
			color: vars.color.foreground.primary,
			fontWeight: vars.font.weight.emphasis,
		},
	},
});

export const empty = style({
	'@layer': {
		components: {
			paddingBlock: vars.space['24'],
			paddingInline: vars.space['16'],
			textAlign: 'center',
		},
	},
});

// The header's field-shaped trigger. It is a button that looks like the field it opens, with the
// shortcut at its end.
export const pill = style({
	'@layer': {
		components: {
			alignItems: 'center',
			backgroundColor: vars.color.background.surface.subdued,
			border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			borderRadius: vars.radius.control,
			color: vars.color.foreground.secondary,
			columnGap: vars.space['8'],
			cursor: 'default',
			display: 'inline-flex',
			fontSize: vars.font.label.fontSize,
			inlineSize: '15rem',
			lineHeight: vars.font.label.lineHeight,
			minBlockSize: vars.controlSize['32'],
			paddingInline: vars.space['12'],
			selectors: {
				'&[data-hovered]': {
					borderColor: vars.color.border.control.hover,
					color: vars.color.foreground.primary,
				},
			},
		},
	},
});

export const pillLabel = style({
	'@layer': {
		components: {
			flex: 1,
			textAlign: 'start',
		},
	},
});

export const pillKeys = style({
	'@layer': {
		components: {
			flexShrink: 0,
		},
	},
});
