import { iconSizeVars } from '@luke-ui/react/icon';
import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { popoverSurface } from '../lib/popover-surface.js';
import { style } from '../styles/layered-style.js';

export const popover = style({
	...popoverSurface,
	minInlineSize: '12rem',
	padding: vars.space['4'],
});

export const menu = style({
	display: 'flex',
	flexDirection: 'column',
	gap: 0,
	outline: 'none',
});

export const item = style({
	alignItems: 'center',
	borderRadius: vars.radius.control,
	color: vars.color.foreground.primary,
	columnGap: vars.space['8'],
	cursor: 'pointer',
	display: 'flex',
	// The type of the small trigger.
	...vars.font.caption,
	fontWeight: vars.font.weight.label,
	minBlockSize: vars.controlSize['32'],
	outline: 'none',
	paddingInline: vars.space['8'],
	textDecoration: 'none',
	// Icons take the text's small size instead of the 24px default.
	vars: iconSizeVars('xsmall'),
	selectors: {
		'&[data-hovered], &[data-focused]': {
			...interactionState('hover'),
		},
		'&[data-pressed]': {
			...interactionState('pressed'),
		},
		'&[data-focus-visible]': {
			outlineColor: vars.color.focus,
			outlineOffset: '-2px',
			outlineStyle: 'solid',
			outlineWidth: '2px',
		},
	},
});
