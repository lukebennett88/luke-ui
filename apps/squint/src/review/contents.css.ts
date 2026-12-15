import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import { focusRing } from '../styles/style-rules.js';

const border = `1px solid ${vars.color.border.control.rest}`;

export const contents = style({
	blockSize: '100%',
	boxSizing: 'border-box',
	display: 'flex',
	flexDirection: 'column',
	minBlockSize: 0,
	padding: '24px 12px 12px',
});

export const list = style({
	flex: 1,
	minBlockSize: 0,
	overflow: 'auto',
	overscrollBehavior: 'contain',
	padding: '2px',
	scrollbarWidth: 'thin',
});

export const group = style({
	marginBlockStart: vars.space['16'],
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
	padding: '2px 8px 4px',
});

export const groupItems = style({
	display: 'grid',
	gap: '1px',
	listStyle: 'none',
	margin: 0,
	padding: 0,
});

export const item = style({
	alignItems: 'center',
	border: '1px solid transparent',
	borderRadius: vars.radius.control,
	boxSizing: 'border-box',
	color: vars.color.foreground.primary,
	display: 'flex',
	fontSize: '0.8125rem',
	fontWeight: vars.font.weight.label,
	gap: vars.space['8'],
	minBlockSize: '32px',
	overflowWrap: 'anywhere',
	padding: '4px 7px',
	textDecoration: 'none',
	selectors: {
		'&[data-overview]': { minBlockSize: '36px', paddingInline: vars.space['8'] },
		'&:hover': { background: vars.color.background.surface.raised },
		'&[aria-current="page"]': {
			background: vars.color.background.accent.subtle,
			borderColor: `color-mix(in oklab, ${vars.color.foreground.accent.rest} 22%, transparent)`,
			color: vars.color.foreground.accent.rest,
		},
		'&:focus-visible': focusRing('-1px'),
	},
});

export const overviewCount = style({
	fontSize: '0.75rem',
	fontVariantNumeric: 'tabular-nums',
	marginInlineStart: 'auto',
});

export const footer = style({
	borderBlockStart: border,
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
