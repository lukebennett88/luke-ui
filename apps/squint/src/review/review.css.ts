import { breakpoints, vars } from '@luke-ui/react/theme';
import { keyframes, style } from '@vanilla-extract/css';
import { appVars } from '../styles/app-tokens.css.js';
import { PHONE, REDUCED_MOTION } from '../styles/style-rules.js';

const desktop = `(inline-size >= ${breakpoints.bp1024}px)`;
const border = `1px solid ${vars.color.border.control.rest}`;

export const app = style({
	background: vars.color.background.surface.base,
	fontFamily: vars.font.label.fontFamily,
	fontSize: vars.font.label.fontSize,
	lineHeight: vars.font.label.lineHeight,
	minBlockSize: '100dvh',
});

export const numeric = style({ fontVariantNumeric: 'tabular-nums' });

export const status = style({
	alignItems: 'center',
	display: 'inline-flex',
	gap: vars.space['4'],
	whiteSpace: 'nowrap',
});

export const headerActions = style({
	alignItems: 'center',
	display: 'flex',
	flexShrink: 0,
	gap: vars.space['8'],
});

export const changeCount = style({
	color: vars.color.foreground.secondary,
	whiteSpace: 'nowrap',
	'@container': { [PHONE]: { display: 'none' } },
});

export const repository = style({
	alignItems: 'center',
	borderInlineStart: border,
	color: vars.color.foreground.secondary,
	display: 'flex',
	fontWeight: vars.font.weight.label,
	gap: vars.space['8'],
	paddingInlineStart: vars.space['12'],
	whiteSpace: 'nowrap',
	'@container': {
		[PHONE]: { display: 'none' },
		'(inline-size < 360px)': { display: 'none' },
	},
});

export const layout = style({
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1fr)',
	minBlockSize: `calc(100dvh - ${appVars.topBarHeight})`,
	'@container': {
		[desktop]: {
			selectors: {
				'&[data-contents-open]': { gridTemplateColumns: '224px minmax(0, 1fr)' },
			},
		},
	},
});

export const sidebar = style({
	alignSelf: 'start',
	background: vars.color.background.surface.subdued,
	blockSize: `calc(100dvh - ${appVars.topBarHeight})`,
	borderInlineEnd: border,
	boxSizing: 'border-box',
	insetBlockStart: appVars.topBarHeight,
	minInlineSize: 0,
	position: 'sticky',
});

export const main = style({
	boxSizing: 'border-box',
	inlineSize: '100%',
	minInlineSize: 0,
	paddingBlock: 'clamp(22px, 2vw, 32px) 64px',
	paddingInline: 'clamp(15px, 2.75vw, 40px)',
});

export const empty = style({
	color: vars.color.foreground.secondary,
	display: 'grid',
	gap: vars.space['12'],
	justifyItems: 'center',
	paddingBlock: vars.space['48'],
	textAlign: 'center',
});

export const overviewLink = style({
	alignItems: 'center',
	color: vars.color.foreground.accent.rest,
	display: 'inline-flex',
	fontWeight: vars.font.weight.heading,
	gap: vars.space['8'],
	textDecoration: 'none',
	selectors: {
		'&:hover': { textDecoration: 'underline' },
	},
});

export const inspectorHeading = style({
	alignItems: 'end',
	display: 'flex',
	gap: vars.space['12'],
	justifyContent: 'space-between',
	marginBlock: '15px 18px',
	'@container': { [PHONE]: { alignItems: 'start', paddingBlockStart: '2px' } },
});

export const inspectorTitle = style({
	fontSize: 'clamp(1.55rem, 2.55vw, 2.25rem)',
	fontWeight: vars.font.weight.heading,
	letterSpacing: '-0.035em',
	lineHeight: 1.15,
	margin: 0,
	overflowWrap: 'anywhere',
});

export const inspectorGroup = style({
	color: vars.color.foreground.secondary,
	margin: '4px 0 0',
});

export const inspectorPager = style({
	alignItems: 'center',
	display: 'flex',
	flexShrink: 0,
	gap: vars.space['8'],
	'@container': { [PHONE]: { gap: vars.space['4'] } },
});

export const pagerPosition = style({
	color: vars.color.foreground.secondary,
	fontSize: vars.font.label.fontSize,
	fontVariantNumeric: 'tabular-nums',
	textAlign: 'center',
	whiteSpace: 'nowrap',
	'@container': { [PHONE]: { fontSize: '0.75rem', minInlineSize: '40px' } },
});

export const inspectorFrame = style({
	border,
	borderRadius: vars.radius.surface,
	overflow: 'hidden',
});

export const inspectorTools = style({
	alignItems: 'center',
	background: vars.color.background.surface.subdued,
	borderBlockEnd: border,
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
	border,
	borderRadius: vars.radius.control,
	display: 'flex',
	padding: '2px',
});

export const segment = style({
	selectors: {
		'&[aria-pressed="true"]': {
			background: vars.color.background.accent.subtle,
			boxShadow: `inset 0 0 0 1px ${vars.color.foreground.accent.rest}`,
			color: vars.color.foreground.accent.rest,
		},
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
	minInlineSize: '7ch',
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

export const modalOverlay = style({
	alignItems: 'center',
	background: vars.color.background.backdrop,
	boxSizing: 'border-box',
	display: 'grid',
	inset: 0,
	justifyItems: 'center',
	padding: vars.space['16'],
	position: 'fixed',
	zIndex: 60,
});

export const modal = style({
	background: vars.color.background.surface.raised,
	border,
	borderRadius: vars.radius.surface,
	boxShadow: vars.shadow.overlay,
	boxSizing: 'border-box',
	inlineSize: 'min(100%, 35rem)',
	maxBlockSize: 'calc(100dvh - 32px)',
	outline: 'none',
	overflow: 'auto',
	padding: vars.space['16'],
});

export const modalDialog = style({
	display: 'grid',
	gap: vars.space['8'],
	outline: 'none',
});

export const modalClose = style({
	justifySelf: 'end',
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
