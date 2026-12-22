import { defineResponsiveProperty } from '../styles/define-responsive-property.js';

/** Responsive negative `margin-inline-start` for `Bleed`. */
export const bleedInlineStartProperty = defineResponsiveProperty(
	'bleed-inline-start',
	(valueVar) => {
		return { marginInlineStart: `calc(-1 * ${valueVar})` };
	},
);

/** Responsive negative `margin-inline-end` for `Bleed`. */
export const bleedInlineEndProperty = defineResponsiveProperty('bleed-inline-end', (valueVar) => {
	return { marginInlineEnd: `calc(-1 * ${valueVar})` };
});

/** Responsive negative `margin-block-start` for `Bleed`. */
export const bleedBlockStartProperty = defineResponsiveProperty('bleed-block-start', (valueVar) => {
	return { marginBlockStart: `calc(-1 * ${valueVar})` };
});

/** Responsive negative `margin-block-end` for `Bleed`. */
export const bleedBlockEndProperty = defineResponsiveProperty('bleed-block-end', (valueVar) => {
	return { marginBlockEnd: `calc(-1 * ${valueVar})` };
});
