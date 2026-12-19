import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { style } from '@vanilla-extract/css';
import {
	interactionStateBackgroundImage,
	interactionStateTransitionProperty,
} from './interaction-state';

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
				'&:active': {
					...interactionState('pressed'),
				},
				'&:focus-visible': {
					outline: `2px solid ${vars.color.focus}`,
					outlineOffset: '2px',
				},
			},
			'@media': {
				// Touch has no hover, and a tap would leave the state stuck. Pressed follows hover so a
				// click on a hovering pointer still shows it.
				'(hover: hover) and (pointer: fine)': {
					selectors: {
						'&:hover': { ...interactionState('hover') },
						'&:active': { ...interactionState('pressed') },
					},
				},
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

/** The card is the positioning context, so the title link's `::after` can cover all of it. */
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
				'&:active': {
					...interactionState('pressed'),
				},
				'&:has(:focus-visible)': {
					outline: `2px solid ${vars.color.focus}`,
					outlineOffset: '2px',
				},
			},
			'@media': {
				'(hover: hover) and (pointer: fine)': {
					selectors: {
						'&:hover': { ...interactionState('hover') },
						'&:active': { ...interactionState('pressed') },
					},
				},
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

export const preview = style({
	'@layer': {
		components: {
			borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			// One fixed height, so every title in a row starts at the same level.
			blockSize: '10rem',
			borderStartEndRadius: `calc(${vars.radius.surface} - ${vars.borderWidth.thin})`,
			borderStartStartRadius: `calc(${vars.radius.surface} - ${vars.borderWidth.thin})`,
			pointerEvents: 'none',
		},
	},
});

export const stretchedLink = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			// Link positions itself, which would shrink the stretched area to the title.
			position: 'static',
			textDecoration: 'none',
			selectors: {
				'&::after': {
					content: '""',
					inset: 0,
					position: 'absolute',
					zIndex: 1,
				},
				// The card draws the focus ring, so the link's own would clip at the card's edge.
				'&:focus-visible': {
					outline: 'none',
				},
			},
		},
	},
});
