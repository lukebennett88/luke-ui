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
	boxShadow: vars.shadow.resting,
	color: vars.color.foreground.accent.onSolid,
	display: 'inline-flex',
	gap: vars.space['8'],
	minBlockSize: vars.controlSize['40'],
	paddingInlineEnd: vars.space['16'],
	paddingInlineStart: vars.space['12'],
	selectors: {
		'&:disabled': { opacity: vars.interaction.disabledOpacity },
	},
	transitionDuration: vars.motion.feedback.duration,
	transitionProperty: 'background-color, box-shadow',
	transitionTimingFunction: vars.motion.feedback.easing,
	userSelect: 'none',
	'@media': {
		// Forced colours replace the fill, so a border marks the button's edge.
		'(forced-colors: active)': { backgroundImage: 'none', borderWidth: vars.borderWidth.thin },
	},
});

export const hovered = style({
	backgroundColor: vars.color.background.accent.solid.hover,
	backgroundImage: vars.controlFinish.raised,
	boxShadow: vars.shadow.raised,
});

// A pressed button is usually hovered too, so this comes after `hovered` to override it.
export const pressed = style({
	backgroundColor: vars.color.background.accent.solid.pressed,
	backgroundImage: vars.controlFinish.recessed,
	boxShadow: vars.shadow.inset,
});
