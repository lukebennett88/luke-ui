import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { style, styleVariants } from '@vanilla-extract/css';

const { background, border, foreground } = vars.color;

const surface = {
	backgroundColor: background.surface.base,
	color: foreground.primary,
};

export const unselected = styleVariants({
	rest: { ...surface, borderColor: border.control.rest },
	hover: { ...surface, ...interactionState('hover'), borderColor: border.control.hover },
	pressed: { ...surface, ...interactionState('pressed'), borderColor: border.control.pressed },
});

const solid = {
	borderColor: border.accent.strong,
	color: foreground.accent.onSolid,
};

export const selected = styleVariants({
	rest: {
		...solid,
		backgroundColor: background.accent.solid.rest,
		backgroundImage: vars.controlFinish.resting,
		boxShadow: vars.shadow.resting,
	},
	hover: {
		...solid,
		backgroundColor: background.accent.solid.hover,
		backgroundImage: vars.controlFinish.raised,
		boxShadow: vars.shadow.raised,
	},
	pressed: {
		...solid,
		backgroundColor: background.accent.solid.pressed,
		backgroundImage: vars.controlFinish.recessed,
		boxShadow: vars.shadow.inset,
	},
});

export const chip = style({
	...vars.font.label,
	alignItems: 'center',
	borderRadius: vars.radius.full,
	borderStyle: 'solid',
	borderWidth: vars.borderWidth.thin,
	display: 'inline-flex',
	gap: vars.space['4'],
	minBlockSize: vars.controlSize['32'],
	paddingInlineEnd: vars.space['12'],
	paddingInlineStart: vars.space['8'],
	selectors: {
		'&:disabled': { opacity: vars.interaction.disabledOpacity },
	},
	transitionDuration: vars.motion.feedback.duration,
	transitionProperty: 'background-color, border-color, box-shadow',
	transitionTimingFunction: vars.motion.feedback.easing,
	userSelect: 'none',
	'@media': {
		// Forced colours replace the fill but not a gradient, which can hide the text.
		'(forced-colors: active)': { backgroundImage: 'none' },
	},
});
