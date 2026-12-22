import { vars } from '../../theme/contract.css.js';
import { style } from '../styles/layered-style.css.js';
import { recipe } from '../styles/recipe.js';

export const iconButtonSizes = {
	medium: vars.controlSize['40'],
	small: vars.controlSize['32'],
};

export const iconButtonReset = style({
	paddingInline: 0,
});

export const iconButtonRecipe = recipe({
	variants: {
		size: {
			medium: {
				inlineSize: iconButtonSizes.medium,
			},
			small: {
				inlineSize: iconButtonSizes.small,
			},
		},
	},
});
