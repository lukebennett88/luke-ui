import { defineResponsiveProperty } from '../styles/define-responsive-property.js';
import { recipe } from '../styles/recipe.js';

/** Responsive `grid-template-columns` for `Grid`. The variable holds the whole track list. */
export const gridColumnsProperty = defineResponsiveProperty('grid-columns', (columnsVar) => ({
	gridTemplateColumns: columnsVar,
}));

/** Responsive `grid-template-rows` for `Grid`. The variable holds the whole track list. */
export const gridRowsProperty = defineResponsiveProperty('grid-rows', (rowsVar) => ({
	gridTemplateRows: rowsVar,
}));

/** Responsive `grid-template-areas` for `Grid`. The variable holds the formatted area rows. */
export const gridAreasProperty = defineResponsiveProperty('grid-areas', (areasVar) => ({
	gridTemplateAreas: areasVar,
}));

/** Recipe for a CSS grid container. */
export const gridRecipe = recipe({
	base: {
		display: 'grid',
	},
});
