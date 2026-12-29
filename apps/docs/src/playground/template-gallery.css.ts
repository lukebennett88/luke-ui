import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import {
	interactionStateBackgroundImage,
	interactionStateTransitionProperty,
} from '../components/interaction-state.js';
import { style } from '../styles/layered-style.js';

/** The card's hover, pressed, and focus states, which `Box` has no props for. */
export const card = style({
	backgroundImage: interactionStateBackgroundImage,
	cursor: 'pointer',
	outline: 'none',
	transition: `${interactionStateTransitionProperty} ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
	selectors: {
		'&[data-hovered]': { ...interactionState('hover') },
		'&[data-pressed]': { ...interactionState('pressed') },
		'&[data-focus-visible]': {
			outline: `2px solid ${vars.color.focus}`,
			outlineOffset: '2px',
		},
	},
	'@media': {
		'(forced-colors: active)': {
			selectors: {
				'&[data-hovered], &[data-focus-visible]': {
					outline: '2px solid Highlight',
					outlineOffset: '2px',
				},
			},
		},
		'(prefers-reduced-motion: reduce)': { transition: 'none' },
	},
});
