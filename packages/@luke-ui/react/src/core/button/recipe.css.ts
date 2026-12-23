import type { ButtonPresentationProps } from '../action-presentation.js';
import { buttonRecipeInternal } from '../primitives/button/recipe.css.js';
import type { RecipeComposition } from '../styles/recipe-types.js';

/** Styles a Button from the same presentation props accepted by `Button`. */
export const buttonRecipe: (input?: ButtonPresentationProps & RecipeComposition) => string =
	buttonRecipeInternal;

/** Presentation props accepted by `buttonRecipe`. */
export type ButtonRecipeVariants = ButtonPresentationProps;
