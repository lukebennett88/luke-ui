import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

export const button = style({
	...vars.font.label,
	alignItems: 'center',
	backgroundColor: vars.color.background.accent.solid.rest,
	backgroundImage: vars.controlFinish.resting,
	borderRadius: vars.radius.full,
	borderStyle: 'solid',
	borderWidth: 0,
	color: vars.color.foreground.accent.onSolid,
	display: 'inline-flex',
	gap: vars.space['4'],
	minBlockSize: vars.controlSize['32'],
	paddingInline: vars.space['12'],
	selectors: {
		'&:disabled': { opacity: vars.interaction.disabledOpacity },
	},
	'@media': {
		// Forced colours replace the fill, so a border marks the button's edge.
		'(forced-colors: active)': { backgroundImage: 'none', borderWidth: vars.borderWidth.thin },
	},
});

export const hovered = style({
	backgroundColor: vars.color.background.accent.solid.hover,
	backgroundImage: vars.controlFinish.raised,
});

// A pressed button is usually hovered too, so this comes after `hovered` to override it.
export const pressed = style({
	backgroundColor: vars.color.background.accent.solid.pressed,
	backgroundImage: vars.controlFinish.recessed,
});
