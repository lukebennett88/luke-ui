import { vars } from '../../../theme/contract.css.js';
import { FONT_METRIC_SCALE } from '../../../theme/font-metric-scale.js';
import { fieldChrome } from '../../styles/field-chrome.js';
import { composeInputStateSelectors } from '../../styles/input-states.js';
import type { RecipeSelection } from '../../styles/recipe-types.js';
import { recipe } from '../../styles/recipe.js';
import {
	textInputInlinePadding,
	textInputInputBase,
	textInputInputPaddingInline,
	textInputInvalidPaddingAdjust,
	touchInputTypography,
} from './styles.css.js';

// A bare `<input>` carries its own state: `:disabled` and `:read-only` match the element itself,
// where the defaults probe for a descendant input.
const input = composeInputStateSelectors({ disabled: ':disabled', readOnly: ':read-only' });

const chrome = fieldChrome({
	disabled: input.disabled,
	focus: input.focusWithin,
	hover: input.hover,
	invalid: input.invalid,
	readOnly: input.readOnly,
});
const forcedChrome = chrome['@media']['(forced-colors: active)'];

/**
 * Recipe for a standalone text input: `<input className={textInputRecipe({ size })} />`.
 *
 * The input draws `fieldChrome` itself. It may stand alone with no error message, so its invalid
 * cue is structural: an inset danger ring thickens the border without changing the box, so the
 * input does not shift when it turns invalid.
 */
export const textInputRecipe = recipe({
	base: {
		...textInputInputBase,
		...chrome,
		// This `@media` replaces the one in `chrome`, so it spreads chrome's forced-colours rule first.
		'@media': {
			'(forced-colors: active)': {
				...forcedChrome,
				selectors: {
					...forcedChrome.selectors,
					// Forced colours drop `box-shadow`, so the invalid cue is a 2px border. The
					// inline padding gives back the extra pixel, so the box and the text do not
					// move, and `outline` stays free for the focus ring.
					[input.invalid]: {
						borderWidth: '2px',
						vars: { [textInputInvalidPaddingAdjust]: '1px' },
					},
				},
			},
		},
		fontFamily: vars.font.family.body,

		selectors: {
			...textInputInputBase.selectors,
			...chrome.selectors,
		},
	},
	defaultVariants: {
		size: 'medium',
	},
	variants: {
		size: {
			medium: {
				blockSize: vars.controlSize['40'],
				fontSize: FONT_METRIC_SCALE[16].fontSize,
				letterSpacing: FONT_METRIC_SCALE[16].letterSpacing,
				lineHeight: FONT_METRIC_SCALE[16].lineHeight,
				paddingInlineEnd: textInputInputPaddingInline,
				paddingInlineStart: textInputInputPaddingInline,
				vars: { [textInputInlinePadding]: vars.space['12'] },
			},
			small: {
				...touchInputTypography,
				blockSize: vars.controlSize['32'],
				fontSize: FONT_METRIC_SCALE[14].fontSize,
				letterSpacing: FONT_METRIC_SCALE[14].letterSpacing,
				lineHeight: FONT_METRIC_SCALE[14].lineHeight,
				paddingInlineEnd: textInputInputPaddingInline,
				paddingInlineStart: textInputInputPaddingInline,
				vars: { [textInputInlinePadding]: vars.space['8'] },
			},
		},
	},
});

/** Variant selection for the `textInput` recipe. */
export type TextInputRecipeVariants = RecipeSelection<typeof textInputRecipe>;

/** Allowed `size` values for the TextInput primitives. */
export type TextInputSize = NonNullable<TextInputRecipeVariants['size']>;
