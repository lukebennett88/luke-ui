import type { ButtonPresentationProps } from '../action-presentation.js';
import { buttonRecipeInternal } from '../primitives/button/recipe.css.js';
import type { RecipeComposition } from '../styles/recipe-types.js';

/**
 * Styles a React Aria `Button` or `ToggleButton` from the presentation props that `Button` accepts.
 * React Aria sets the state attributes that the hover, pressed, disabled, and pending styles match.
 * A native `<button>` does not have them, so it only gets the resting appearance.
 */
export const buttonRecipe: (input?: ButtonPresentationProps & RecipeComposition) => string =
	buttonRecipeInternal;

/** Presentation props accepted by `buttonRecipe`. */
export type ButtonRecipeVariants = ButtonPresentationProps;
