import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import { focusRing, PHONE } from '../styles/style-rules.js';

export const contents = style({
	blockSize: '100%',
	boxSizing: 'border-box',
	display: 'flex',
	flexDirection: 'column',
	minBlockSize: 0,
	padding: '16px 8px 12px',
});

export const top = style({
	display: 'grid',
	gap: vars.space['12'],
	paddingInline: vars.space['4'],
});

export const header = style({
	alignItems: 'center',
	display: 'flex',
	justifyContent: 'space-between',
});

export const filters = style({
	display: 'grid',
	gap: vars.space['8'],
	minInlineSize: 0,
});

export const filterOptions = style({
	alignItems: 'center',
	display: 'flex',
	flexWrap: 'wrap',
	gap: vars.space['8'],
});

export const list = style({
	flex: 1,
	minBlockSize: 0,
	overflow: 'auto',
	overscrollBehavior: 'contain',
	padding: '2px 4px 24px',
	position: 'relative',
	scrollbarWidth: 'thin',
});

export const group = style({
	marginBlockStart: vars.space['8'],
});

export const groupHeading = style({
	alignItems: 'start',
	color: vars.color.foreground.secondary,
	display: 'flex',
	fontSize: '0.75rem',
	fontVariantNumeric: 'tabular-nums',
	fontWeight: vars.font.weight.heading,
	gap: vars.space['8'],
	justifyContent: 'space-between',
	padding: '4px 8px',
});

export const groupItems = style({
	display: 'grid',
	gap: 0,
	listStyle: 'none',
	margin: 0,
	padding: 0,
});

export const item = style({
	alignItems: 'center',
	borderRadius: vars.radius.control,
	boxSizing: 'border-box',
	color: vars.color.foreground.primary,
	display: 'flex',
	fontSize: '0.8125rem',
	fontWeight: vars.font.weight.label,
	gap: vars.space['8'],
	minBlockSize: '32px',
	overflowWrap: 'anywhere',
	padding: '4px 8px',
	textDecoration: 'none',
	'@container': { [PHONE]: { minBlockSize: '44px' } },
	selectors: {
		'&[data-overview]': { paddingInline: vars.space['8'] },
		'&:hover': { background: vars.color.background.surface.raised },
		'&[aria-current="page"]': {
			background: vars.color.background.accent.subtle,
			color: vars.color.foreground.accent.rest,
		},
		'&:focus-visible': focusRing('0px'),
	},
});

export const empty = style({
	color: vars.color.foreground.secondary,
	fontSize: '0.8125rem',
	padding: vars.space['8'],
});

export const overviewCount = style({
	fontSize: '0.75rem',
	fontVariantNumeric: 'tabular-nums',
	marginInlineStart: 'auto',
});

export const footer = style({
	display: 'grid',
	gap: '2px',
	marginBlockStart: vars.space['8'],
	paddingBlockStart: vars.space['8'],
});

export const footerAction = style({
	inlineSize: '100%',
	justifyContent: 'start',
});

globalStyle(`${footerAction} [data-keyboard-key]`, { marginInlineStart: 'auto' });
