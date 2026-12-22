/**
 * Authoring for responsive properties. Call only from `.css.ts` modules. The runtime lives in
 * `responsive-engine.ts`.
 */
import { createVar, style } from '@vanilla-extract/css';
import { addFunctionSerializer } from '@vanilla-extract/css/functionSerializer';
import { layers } from './layers.css.js';
import type { LayerName } from './layers.css.js';
import { responsiveConditions } from './responsive-conditions.js';
import type { ResponsiveCondition } from './responsive-conditions.js';
import { createSprinklesFn } from './responsive-engine.js';
import type {
	ConditionNames,
	ResponsiveCssProperty,
	SprinklesFn,
	Utility,
} from './responsive-engine.js';

/** Every condition, from narrow to wide. */
export const allConditions = Object.keys(responsiveConditions) as Array<ResponsiveCondition>;

type DefineOptions = {
	/** Defaults to every responsive condition. */
	conditions?: ReadonlyArray<ResponsiveCondition>;
	/** Defaults to `recipes`. */
	layer?: LayerName;
	/** Selector for every rule, such as `&&` to raise its specificity. */
	selector?: string;
};

/**
 * Defines a variable and a class per condition for one CSS property. Conditions run from narrow to
 * wide, so a wider breakpoint's rule follows the narrower ones and wins when both match. Properties
 * that overlap also cascade in definition order, so define a shorthand before its longhands.
 */
export function defineResponsiveProperty(
	name: string,
	toDeclaration: (cssVar: string) => Record<string, string>,
	{ conditions = allConditions, layer = 'recipes', selector }: DefineOptions = {},
): ResponsiveCssProperty {
	const conditionVars = conditions.map((condition) => {
		return [condition, createVar(`${name}-${condition}`)] as const;
	});
	const classes: ConditionNames = {};
	for (const [condition, cssVar] of conditionVars) {
		const rule = withCondition(condition, toDeclaration(cssVar));
		classes[condition] = style(
			{ '@layer': { [layers[layer]]: selector ? { selectors: { [selector]: rule } } : rule } },
			`${name}-${condition}`,
		);
	}

	return { classes, vars: Object.fromEntries(conditionVars) };
}

/** Limits a rule to one condition. `initial` always applies, so its rule is unchanged. */
export function withCondition<Rule extends object>(
	condition: ResponsiveCondition,
	rule: Rule,
): Rule | { '@container': Record<string, Rule> } {
	const query = responsiveConditions[condition];
	return '@container' in query ? { '@container': { [query['@container']]: rule } } : rule;
}

/** Builds the function that turns utility props into a `className` and `style`. */
export function defineSprinkles(utilities: Record<string, Utility>): SprinklesFn {
	return addFunctionSerializer(createSprinklesFn(utilities), {
		args: [utilities],
		importName: 'createSprinklesFn',
		importPath: '#responsive-engine',
	});
}
