import { breakpoints, vars } from '@luke-ui/react/theme';
import { globalStyle, keyframes, style } from '@vanilla-extract/css';
import { appVars } from '../styles/app-tokens.css.js';
import { focusRing, PHONE, REDUCED_MOTION } from '../styles/style-rules.js';

const desktop = `(inline-size >= ${breakpoints.bp1024}px)`;
const border = `1px solid ${vars.color.border.control.rest}`;

export const app = style({
	background: vars.color.background.surface.subdued,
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

export const layout = style({
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1fr)',
	minBlockSize: `calc(100dvh - ${appVars.topBarHeight})`,
	'@container': {
		[desktop]: {
			selectors: {
				'&[data-contents-open]': { gridTemplateColumns: '17rem minmax(0, 1fr)' },
			},
		},
	},
});

export const sidebar = style({
	alignSelf: 'start',
	background: vars.color.background.surface.subdued,
	blockSize: `calc(100dvh - ${appVars.topBarHeight})`,
	boxSizing: 'border-box',
	insetBlockStart: appVars.topBarHeight,
	minInlineSize: 0,
	position: 'sticky',
});

export const main = style({
	borderRadius: vars.radius.surface,
	boxSizing: 'border-box',
	inlineSize: '100%',
	minInlineSize: 0,
	paddingBlock: 'clamp(22px, 2vw, 32px) 64px',
	paddingInline: 'clamp(15px, 2.75vw, 40px)',
	'@container': {
		[PHONE]: { paddingBlockEnd: vars.space['32'] },
	},
});

export const empty = style({
	color: vars.color.foreground.secondary,
	display: 'grid',
	gap: vars.space['12'],
	justifyItems: 'center',
	paddingBlock: vars.space['48'],
	textAlign: 'center',
});

export const reviewHeading = style({
	alignItems: 'end',
	display: 'grid',
	gap: vars.space['16'],
	gridTemplateColumns: 'minmax(0, 1fr) auto',
	'@container': { [PHONE]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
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
	fontWeight: vars.font.weight.label,
	gap: vars.space['8'],
	textDecoration: 'none',
	selectors: {
		'&:focus-visible': focusRing('2px'),
		'&:hover': { textDecoration: 'underline' },
	},
});

export const inspectorMetadata = style({
	alignItems: 'center',
	display: 'flex',
	flexWrap: 'wrap',
	fontSize: vars.font.caption.fontSize,
	gap: vars.space['12'],
});

export const inspectorHeading = style({
	alignItems: 'end',
	display: 'flex',
	gap: vars.space['12'],
	justifyContent: 'space-between',
	marginBlock: `${vars.space['8']} ${vars.space['16']}`,
});

export const inspectorTitle = style({
	overflowWrap: 'anywhere',
});

export const inspectorGroup = style({
	color: vars.color.foreground.secondary,
});

export const inspectorFrame = style({
	border: `1px solid ${vars.color.border.decorative}`,
	borderRadius: vars.radius.surface,
});

export const inspectorTools = style({
	alignItems: 'center',
	background: vars.color.background.surface.subdued,
	borderStartEndRadius: vars.radius.surface,
	borderStartStartRadius: vars.radius.surface,
	borderBlockEnd: `1px solid ${vars.color.border.decorative}`,
	display: 'flex',
	flexWrap: 'wrap',
	gap: vars.space['4'],
	justifyContent: 'space-between',
	padding: vars.space['8'],
	'@container': { [PHONE]: { justifyContent: 'flex-start', padding: vars.space['4'] } },
});

export const toolsGroup = style({
	alignItems: 'center',
	display: 'flex',
	flexWrap: 'wrap',
	gap: vars.space['8'],
	'@container': { [PHONE]: { display: 'contents' } },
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

export const inlineControls = style({
	alignItems: 'center',
	display: 'flex',
	fontVariantNumeric: 'tabular-nums',
	gap: vars.space['4'],
	whiteSpace: 'nowrap',
});

export const regionPosition = style({
	color: vars.color.foreground.secondary,
	fontSize: '0.75rem',
	minInlineSize: '13ch',
	textAlign: 'center',
});

export const zoomControl = style({
	fontVariantNumeric: 'tabular-nums',
	minInlineSize: '5ch',
});

export const inspectorFooter = style({
	alignItems: 'center',
	display: 'flex',
	flexWrap: 'wrap',
	gap: vars.space['8'],
	marginBlockStart: vars.space['12'],
});

export const inspectorActions = style({
	alignItems: 'center',
	display: 'flex',
	flexWrap: 'wrap',
	gap: vars.space['8'],
	marginInlineStart: 'auto',
});

export const flagAction = style({ minInlineSize: '8rem' });

export const currentState = style({
	alignItems: 'center',
	color: vars.color.foreground.secondary,
	display: 'inline-flex',
	fontSize: '0.8125rem',
	fontWeight: vars.font.weight.label,
	gap: vars.space['8'],
});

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

export const drawerContent = style({
	background: vars.color.background.surface.raised,
	blockSize: '100%',
	display: 'flex',
	flexDirection: 'column',
	minBlockSize: 0,
});

const rise = keyframes({ from: { opacity: 0, translate: '0 12px' } });

export const toast = style({
	animation: `${rise} 180ms cubic-bezier(0.16, 1, 0.3, 1)`,
	background: vars.color.background.surface.raised,
	border,
	borderRadius: vars.radius.surface,
	bottom: `calc(${vars.space['16']} + env(safe-area-inset-bottom))`,
	boxShadow: vars.shadow.floating,
	boxSizing: 'border-box',
	insetInlineEnd: vars.space['16'],
	maxInlineSize: `calc(100vw - ${vars.space['32']})`,
	paddingBlock: '6px',
	paddingInline: `${vars.space['12']} 6px`,
	position: 'fixed',
	zIndex: 40,
	'@media': { [REDUCED_MOTION]: { animation: 'none' } },
});

export const reviewError = style({
	alignItems: 'center',
	background: vars.color.background.surface.raised,
	border,
	borderRadius: vars.radius.surface,
	boxShadow: vars.shadow.floating,
	display: 'flex',
	gap: vars.space['8'],
	insetBlockStart: `calc(${appVars.topBarHeight} + ${vars.space['8']})`,
	insetInlineEnd: vars.space['16'],
	maxInlineSize: 'calc(100vw - 32px)',
	padding: vars.space['8'],
	position: 'fixed',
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
