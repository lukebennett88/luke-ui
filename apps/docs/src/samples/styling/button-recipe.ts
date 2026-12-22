import { buttonRecipe } from '@luke-ui/react/button';
import type { ButtonRecipeVariants } from '@luke-ui/react/button';

const variants: ButtonRecipeVariants = {
	appearance: 'button',
	tone: 'neutral',
	prominence: 'standard',
};

export const className = buttonRecipe({ ...variants, className: 'my-class' });
