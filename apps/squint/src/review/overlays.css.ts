import { vars } from '@luke-ui/react/theme';
import { createVar, style } from '@vanilla-extract/css';
import { REDUCED_MOTION } from '../styles/style-rules.js';

const drawerOffset = createVar();

/* ----------------------------------------------------------------- drawer */

export const drawerOverlay = style({
	backgroundColor: vars.color.background.backdrop,
	inset: 0,
	position: 'fixed',
	transition: `background-color ${vars.motion.enter.duration} ${vars.motion.enter.easing}`,
	zIndex: 60,
	selectors: {
		'&[data-entering], &[data-exiting]': { backgroundColor: 'transparent' },
		'&[data-exiting]': {
			pointerEvents: 'none',
			transition: `background-color ${vars.motion.exit.duration} ${vars.motion.exit.easing}`,
		},
	},
});

export const drawer = style({
	blockSize: '100%',
	boxShadow: vars.shadow.overlay,
	fontFamily: vars.font.label.fontFamily,
	fontSize: vars.font.label.fontSize,
	inlineSize: 'min(22rem, 90vw)',
	lineHeight: vars.font.label.lineHeight,
	marginInlineStart: 'auto',
	outline: 'none',
	position: 'relative',
	transition: `translate ${vars.motion.enter.duration} ${vars.motion.enter.easing}`,
	translate: 'none',
	vars: { [drawerOffset]: '100%' },
	selectors: {
		'&:dir(rtl)': { vars: { [drawerOffset]: '-100%' } },
		'&[data-entering], &[data-exiting]': { translate: `${drawerOffset} 0` },
		'&[data-exiting]': {
			transition: `translate ${vars.motion.exit.duration} ${vars.motion.exit.easing}`,
		},
	},
	'@media': {
		[REDUCED_MOTION]: {
			transition: 'none',
			selectors: { '&[data-entering], &[data-exiting]': { translate: 'none', transition: 'none' } },
		},
	},
});
