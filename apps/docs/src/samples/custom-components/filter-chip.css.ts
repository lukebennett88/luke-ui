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
	paddingInline: vars.space['12'],
	selectors: {
		'&:disabled': { opacity: vars.interaction.disabledOpacity },
	},
});

export const selected = style({
	backgroundColor: vars.color.background.accent.subtle,
});

export const hovered = style({
	...interactionState('hover'),
	borderColor: vars.color.border.control.hover,
});

// A pressed chip is usually hovered too, so this comes after `hovered` to override it.
export const pressed = style({
	...interactionState('pressed'),
	borderColor: vars.color.border.control.pressed,
});
