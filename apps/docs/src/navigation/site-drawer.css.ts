import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { createVar } from '@vanilla-extract/css';
import { overlayMotion } from '../lib/overlay-motion.js';
import { style } from '../styles/layered-style.js';
import { navLinkMinBlockSize } from './docs-shell.css.js';

// `translate` is physical, so the sign flips in RTL.
const drawerOffset = createVar();

// The scrim is a pseudo-element so its fade does not multiply into the panel's opacity. React Aria
// cannot see pseudo-element animations, so the panel's exit must last as long as the scrim's fade to
// keep the overlay mounted.
export const overlay = style({
	...overlayMotion({
		hidden: { opacity: 0 },
		properties: ['opacity'],
		pseudo: '::before',
		rule: {
			inset: 0,
			position: 'fixed',
			zIndex: 100,
			selectors: {
				'&[data-exiting]': { pointerEvents: 'none' },
				'&::before': {
					backgroundColor: vars.color.background.backdrop,
					content: '""',
					inset: 0,
					position: 'absolute',
				},
			},
		},
	}),
});

export const modal = style({
	...overlayMotion({
		hidden: { translate: `${drawerOffset} 0` },
		properties: ['translate'],
		rule: {
			backgroundColor: vars.color.background.surface.raised,
			blockSize: '100%',
			boxShadow: vars.shadow.overlay,
			inlineSize: 'min(22rem, 90vw)',
			marginInlineStart: 'auto',
			position: 'relative',
			translate: 'none',
			vars: { [drawerOffset]: '100%' },
			selectors: {
				'&:dir(rtl)': {
					vars: { [drawerOffset]: '-100%' },
				},
			},
		},
	}),
});

export const dialog = style({
	blockSize: '100%',
	display: 'flex',
	flexDirection: 'column',
	minBlockSize: 0,
	overflow: 'hidden',
});

/** Rows grow to touch-target size. */
export const body = style({
	vars: { [navLinkMinBlockSize]: '2.75rem' },
});

export const segment = style({
	alignItems: 'center',
	borderRadius: vars.radius.control,
	color: vars.color.foreground.secondary,
	display: 'flex',
	fontSize: vars.font.label.fontSize,
	justifyContent: 'center',
	lineHeight: vars.font.label.lineHeight,
	minBlockSize: '2.75rem',
	paddingInline: vars.space['8'],
	textAlign: 'center',
	textDecoration: 'none',
	'@media': {
		'(hover: hover) and (pointer: fine)': {
			selectors: {
				'&:hover': {
					...interactionState('hover'),
					color: vars.color.foreground.primary,
				},
			},
		},
	},
	selectors: {
		'&:active': {
			...interactionState('pressed'),
			color: vars.color.foreground.primary,
		},
		'&:focus-visible': {
			outlineOffset: '-2px',
		},
		'&[aria-current="page"]': {
			...interactionState('pressed'),
			color: vars.color.foreground.primary,
			fontWeight: vars.font.weight.emphasis,
		},
	},
});
