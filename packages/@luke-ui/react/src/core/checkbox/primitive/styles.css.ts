import { createVar } from '@vanilla-extract/css';
import { vars } from '../../../theme/contract.css.js';
import { FONT_METRIC_SCALE } from '../../../theme/font-metric-scale.js';
import {
	choiceControl,
	choiceForcedColors,
	choiceIndicator,
	choiceIndicatorSelectors,
	choiceSizeVars,
} from '../../primitives/field/choice-control.css.js';
import type { RecipeSelection } from '../../styles/recipe-types.js';
import { recipe } from '../../styles/recipe.js';
import type { SlottedConfigInput } from '../../styles/recipe.js';
import { CHECKBOX_GLYPH_SIZE } from '../checkbox-sizing.js';

const checkboxGlyphSize = createVar();

/**
 * Strokes a mark path that draws in while `drawn` matches and hides at once otherwise, so only the
 * current target is ever visible. `opacity` is not transitioned: a path that stops being the target
 * disappears on the same frame, whatever its offset. Its offset still eases back to undrawn while
 * hidden, so showing it again mid-way continues from where it is instead of snapping.
 */
function markPath(drawn: string) {
	return {
		'@media': {
			// The mark appears with no draw. Colour feedback elsewhere on the box still transitions.
			'(prefers-reduced-motion: reduce)': {
				transitionDuration: '0s',
			},
		},
		fill: 'none',
		opacity: 0,
		stroke: 'currentColor',
		strokeDasharray: '1 2',
		strokeDashoffset: 1,
		strokeLinecap: 'butt',
		strokeLinejoin: 'round',
		// 3 of the 24 viewBox units, a 2px stroke on the 16px `medium` mark.
		strokeWidth: 3,
		transitionDuration: vars.motion.feedback.duration,
		transitionProperty: 'stroke-dashoffset',
		transitionTimingFunction: vars.motion.feedback.easing,
		selectors: {
			[drawn]: {
				opacity: 1,
				strokeDashoffset: 0,
			},
		},
	} as const;
}

const chosen = ':is([data-selected="true"], [data-indeterminate="true"])';

const checkboxConfig = {
	slots: {
		root: {
			minInlineSize: 0,
		},
		control: choiceControl,
		indicator: {
			...choiceIndicator,
			'@media': { '(forced-colors: active)': choiceForcedColors(chosen) },
			borderRadius: vars.radius.detail,
			selectors: choiceIndicatorSelectors(chosen),
		},
		// The mark is an SVG drawn by `stroke-dashoffset`. Each path has `pathLength="1"`, so a dash
		// of 1 with an offset of 1 is fully undrawn and 0 is fully drawn. A butt cap leaves nothing
		// visible at zero length. A CSS transition, unlike keyframes, reverses from wherever it is
		// when the state flips, so rapid toggles stay interruptible.
		mark: {
			blockSize: checkboxGlyphSize,
			flexShrink: 0,
			inlineSize: checkboxGlyphSize,
			overflow: 'visible',
		},
		markCheck: markPath('[data-selected="true"]:not([data-indeterminate="true"]) &'),
		markDash: markPath('[data-indeterminate="true"] &'),
	},
	defaultVariants: {
		size: 'medium',
	},
	variants: {
		size: {
			medium: {
				root: { vars: { ...choiceSizeVars.medium, [checkboxGlyphSize]: CHECKBOX_GLYPH_SIZE } },
			},
			small: {
				root: {
					vars: { ...choiceSizeVars.small, [checkboxGlyphSize]: FONT_METRIC_SCALE[12].fontSize },
				},
			},
		},
	},
} as const satisfies SlottedConfigInput;

/**
 * Slotted recipe for the Checkbox primitive anatomy. It is private: its slots depend on the
 * Checkbox parts and their state attributes.
 */
export const checkboxRecipe = recipe(checkboxConfig);

/** Outer variant selection for the Checkbox recipe. */
export type CheckboxRecipeVariants = RecipeSelection<typeof checkboxRecipe>;
