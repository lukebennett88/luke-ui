import { vars } from '../../../theme/contract.css.js';
import type { RecipeSelection } from '../../styles/recipe-types.js';
import { recipe } from '../../styles/recipe.js';
import type { SlottedConfigInput } from '../../styles/recipe.js';
import {
	choiceControl,
	choiceForcedColors,
	choiceIndicator,
	choiceIndicatorSelectors,
	choiceSizeVars,
} from '../field/choice-control.css.js';

/**
 * The selected mark grows in from this scale. The mark is 8 to 10px across, so a start near 1
 * changes it by about a pixel and the selection reads as a fade. Half size is a clear grow that
 * still starts from a visible dot, not from nothing.
 */
const markEnterScale = 0.5;

const selected = '[data-selected="true"]';

const radioConfig = {
	slots: {
		group: {
			minInlineSize: 0,
		},
		root: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['4'],
			minInlineSize: 0,
		},
		control: choiceControl,
		indicator: {
			...choiceIndicator,
			'@media': {
				'(forced-colors: active)': choiceForcedColors(selected),
				'(prefers-reduced-motion: reduce)': {
					transitionDuration: '0s',
				},
			},
			borderRadius: vars.radius.full,
			boxSizing: 'border-box',
			selectors: choiceIndicatorSelectors(selected),
		},
		// The mark is always laid out and centred. Unselected it is transparent and slightly small;
		// selected it grows in. Only the selected state carries a transition, and a transition runs
		// with the destination state's properties, so selecting animates while deselecting hides at
		// once. That leaves one visible mark at a time, as Checkbox does. A transition, unlike
		// keyframes, retargets from wherever it is, so rapid changes stay interruptible.
		mark: {
			'@media': {
				'(forced-colors: active)': {
					// Disabled comes last, as it does on the indicator, so a disabled dot is not
					// `HighlightText` on the indicator's `Canvas`.
					selectors: {
						'[data-selected="true"] &': { backgroundColor: 'HighlightText' },
						'[data-disabled="true"] &': { backgroundColor: 'GrayText' },
					},
				},
				// The mark appears with no growth. Colour feedback on the circle still transitions.
				'(prefers-reduced-motion: reduce)': {
					selectors: {
						'[data-selected="true"] &': { transitionDuration: '0s' },
					},
				},
			},
			backgroundColor: 'currentColor',
			blockSize: '50%',
			borderRadius: vars.radius.full,
			flexShrink: 0,
			inlineSize: '50%',
			opacity: 0,
			transform: `scale(${markEnterScale})`,
			selectors: {
				'[data-selected="true"] &': {
					opacity: 1,
					transform: 'scale(1)',
					transitionDuration: vars.motion.feedback.duration,
					transitionProperty: 'opacity, transform',
					transitionTimingFunction: vars.motion.feedback.easing,
				},
			},
		},
	},
	defaultVariants: {
		size: 'medium',
	},
	variants: {
		size: {
			medium: { root: { vars: choiceSizeVars.medium } },
			small: { root: { vars: choiceSizeVars.small } },
		},
	},
} as const satisfies SlottedConfigInput;

export const radioRecipe = recipe(radioConfig);
export type RadioRecipeVariants = RecipeSelection<typeof radioRecipe>;
