import { iconSizeVars } from '@luke-ui/react/icon';
import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { style } from '@vanilla-extract/css';
import { overlayMotion } from '../lib/overlay-motion.js';

/**
 * Low-prominence buttons keep their padding, so the first one sits inside the title's edge. Pull
 * the row back so its icon lines up with the text above.
 */
export const row = style({
	'@layer': {
		components: {
			alignItems: 'center',
			columnGap: vars.space['4'],
			display: 'flex',
			flexWrap: 'wrap',
			marginInlineStart: `calc(${vars.space['12']} * -1)`,
			rowGap: vars.space['4'],
		},
	},
});

/** Copy feedback beside the trigger. It stays mounted so assistive technology announces changes. */
export const status = style({
	'@layer': {
		components: {
			paddingInline: vars.space['12'],
			selectors: {
				'&:empty': {
					padding: 0,
				},
			},
		},
	},
});

export const popover = style({
	'@layer': {
		components: {
			...overlayMotion({
				hidden: { opacity: 0, translate: '0 -4px' },
				properties: ['opacity', 'translate'],
				rule: {
					backgroundColor: vars.color.background.surface.raised,
					border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
					borderRadius: vars.radius.surface,
					boxShadow: vars.shadow.floating,
					minInlineSize: '12rem',
					padding: vars.space['4'],
					translate: 'none',
					zIndex: 50,
				},
			}),
		},
	},
});

export const menu = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
			gap: 0,
			outline: 'none',
		},
	},
});

export const item = style({
	'@layer': {
		components: {
			alignItems: 'center',
			borderRadius: vars.radius.control,
			color: vars.color.foreground.primary,
			columnGap: vars.space['8'],
			cursor: 'pointer',
			display: 'flex',
			// The type of the small "Page" trigger.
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
		},
	},
});
