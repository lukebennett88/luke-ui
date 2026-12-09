import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { style } from '@vanilla-extract/css';
import {
	interactionStateBackgroundImage,
	interactionStateTransitionProperty,
} from './interaction-state';
import { specimenSurface } from './specimen-surface.js';

/**
 * Soft bordered surface link. Background states live here (not on Box sprinkles) so hover/pressed
 * are not overridden by the utilities-layer `backgroundColor` class.
 */
export const cardLink = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.base,
			backgroundImage: interactionStateBackgroundImage,
			color: vars.color.foreground.primary,
			textDecoration: 'none',
			transition: `${interactionStateTransitionProperty} ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
			selectors: {
				'&:hover': {
					...interactionState('hover'),
				},
				'&:active': {
					...interactionState('pressed'),
				},
				'&:focus-visible': {
					outline: `2px solid ${vars.color.focus}`,
					outlineOffset: '2px',
				},
			},
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
			},
		},
	},
});

export const cardLinkAlignEnd = style({
	'@layer': {
		components: {
			textAlign: 'end',
		},
	},
});

/** The preview card is the link's positioning context, so the title's link can cover all of it. */
export const previewCard = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.base,
			backgroundImage: interactionStateBackgroundImage,
			display: 'flex',
			flexDirection: 'column',
			overflow: 'hidden',
			position: 'relative',
			transition: `${interactionStateTransitionProperty} ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
			selectors: {
				'&:hover': {
					...interactionState('hover'),
				},
				'&:active': {
					...interactionState('pressed'),
				},
				'&:has(:focus-visible)': {
					outline: `2px solid ${vars.color.focus}`,
					outlineOffset: '2px',
				},
			},
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
			},
		},
	},
});

/** The specimen tile: the same surface as an example stage, ruled off from the text below. */
export const preview = style({
	'@layer': {
		components: {
			alignItems: 'center',
			...specimenSurface,
			borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			boxShadow: vars.shadow.inset,
			boxSizing: 'border-box',
			display: 'flex',
			// Takes the row's spare height, so text sits at the same level across a row of cards.
			flexGrow: 1,
			flexShrink: 0,
			justifyContent: 'center',
			minBlockSize: '10rem',
			overflow: 'hidden',
			padding: vars.space['16'],
			pointerEvents: 'none',
		},
	},
});

export const previewText = style({
	'@layer': {
		components: {
			padding: vars.space['16'],
		},
	},
});

export const stretchedLink = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			textDecoration: 'none',
			selectors: {
				'&::after': {
					content: '""',
					inset: 0,
					position: 'absolute',
					zIndex: 1,
				},
				// The card draws the focus ring, so the link's own would clip against the card's edge.
				'&:focus-visible': {
					outline: 'none',
				},
			},
		},
	},
});
