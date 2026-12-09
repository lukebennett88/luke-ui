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
			flexWrap: 'nowrap',
			marginInlineStart: `calc(${vars.space['12']} * -1)`,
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
					minInlineSize: '14rem',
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
			columnGap: vars.space['12'],
			cursor: 'pointer',
			display: 'flex',
			fontSize: vars.font.label.fontSize,
			lineHeight: vars.font.label.lineHeight,
			minBlockSize: vars.controlSize['40'],
			outline: 'none',
			paddingInline: vars.space['12'],
			textDecoration: 'none',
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
