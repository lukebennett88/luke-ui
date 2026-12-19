import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import { focusRing, PHONE } from '../styles/style-rules.js';

export const list = style({
	paddingBlockStart: '2px',
	scrollbarWidth: 'thin',
});

export const item = style({
	color: vars.color.foreground.primary,
	fontSize: '0.8125rem',
	fontWeight: vars.font.weight.label,
	minBlockSize: '32px',
	overflowWrap: 'anywhere',
	textDecoration: 'none',
	'@container': { [PHONE]: { minBlockSize: '44px' } },
	selectors: {
		'&:hover': { background: vars.color.background.surface.raised },
		'&[aria-current="page"]': {
			background: vars.color.background.accent.subtle,
			color: vars.color.foreground.accent.rest,
		},
		'&:focus-visible': focusRing('0px'),
	},
});

export const overviewCount = style({ marginInlineStart: 'auto' });

export const footerAction = style({
	inlineSize: '100%',
	justifyContent: 'start',
});

globalStyle(`${footerAction} [data-keyboard-key]`, { marginInlineStart: 'auto' });
