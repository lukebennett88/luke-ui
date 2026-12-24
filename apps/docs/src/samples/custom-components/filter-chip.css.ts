import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { style } from '@vanilla-extract/css';

export const chip = style({
	...vars.font.label,
	alignItems: 'center',
	backgroundColor: vars.color.background.surface.base,
	borderColor: vars.color.border.control.rest,
	borderRadius: vars.radius.full,
	borderStyle: 'solid',
	borderWidth: vars.borderWidth.thin,
	color: vars.color.foreground.primary,
	display: 'inline-flex',
	gap: vars.space['4'],
	minBlockSize: vars.controlSize['32'],
	// The icon has its own space around it, so its side needs less padding.
	paddingInlineEnd: vars.space['12'],
	paddingInlineStart: vars.space['8'],
	selectors: {
		'&:disabled': { opacity: vars.interaction.disabledOpacity },
	},
	transitionDuration: vars.motion.feedback.duration,
	transitionProperty: 'background-color, border-color',
	transitionTimingFunction: vars.motion.feedback.easing,
	userSelect: 'none',
});

export const hovered = style({
	...interactionState('hover'),
	borderColor: vars.color.border.control.hover,
});

// The order matters. A pressed chip is usually hovered too, so `pressed` overrides `hovered`.
export const pressed = style({
	...interactionState('pressed'),
	borderColor: vars.color.border.control.pressed,
});

// A selected chip keeps its accent outline on hover and press, so this comes last.
export const selected = style({
	backgroundColor: vars.color.background.accent.subtle,
	borderColor: vars.color.border.accent.strong,
});
