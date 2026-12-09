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
			// No `overflow: hidden`: it would clip the focus ring. The preview rounds its own corners.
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
				'(forced-colors: active)': {
					selectors: {
						'&:hover, &:has(:focus-visible)': {
							outline: '2px solid Highlight',
							outlineOffset: '2px',
						},
					},
				},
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
			// One fixed height, so every title in a row starts at the same level.
			blockSize: '10rem',
			borderStartEndRadius: `calc(${vars.radius.surface} - ${vars.borderWidth.thin})`,
			borderStartStartRadius: `calc(${vars.radius.surface} - ${vars.borderWidth.thin})`,
			flexGrow: 0,
			flexShrink: 0,
			justifyContent: 'center',
			overflow: 'hidden',
			padding: vars.space['16'],
			pointerEvents: 'none',
		},
	},
});

export const previewText = style({
	'@layer': {
		components: {
			// Fills the card below the preview, so cards of different text length end evenly.
			flexGrow: 1,
			padding: vars.space['16'],
		},
	},
});

export const stretchedLink = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			// Link positions itself, which would shrink the stretched area to the title. Let the card
			// be the containing block.
			position: 'static',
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
