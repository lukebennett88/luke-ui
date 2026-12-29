/**
 * Responsive style runtime for `Box`, the layout components, `Bleed`, and `Grid`. Vanilla Extract's
 * function serializer imports `createSprinklesFn` from `#responsive-engine`, which Vite aliases here
 * and pack bundles as a relative chunk. This module is not a public package subpath.
 *
 * Components import this module at runtime, so it must not import Vanilla Extract's authoring API.
 * Authoring lives in `define-responsive-property.ts`.
 */
import { assignInlineVars } from '@vanilla-extract/dynamic';
import type { ResponsiveCondition } from './responsive-conditions.js';
import type { ResponsivePropValue } from './responsive.js';

/** A generated name for each condition. A property that is not responsive has only `initial`. */
export type ConditionNames = Partial<Record<ResponsiveCondition, string>>;

/** One CSS property. The class for each condition sets the property to that condition's variable. */
export type ResponsiveCssProperty = {
	classes: ConditionNames;
	vars: ConditionNames;
};

/** A property set through variables. Its scale maps tokens to CSS, and other values pass through. */
type VariableUtility = ResponsiveCssProperty & { scale?: Record<string, string> };

/**
 * A property that sets several declarations at once. Tokens that set the same declarations share a
 * context, which has one class per condition. A token supplies one value for each context variable.
 */
export type TokenUtility = {
	contexts: Record<
		string,
		Partial<Record<ResponsiveCondition, { className: string; vars: ReadonlyArray<string> }>>
	>;
	tokens: Record<string, { context: string; values: ReadonlyArray<string> }>;
};

export type Utility = TokenUtility | VariableUtility;

type StyleProps = { className: string; style: Record<string, string> };

export type SprinklesFn = {
	(props: object): StyleProps;
	properties: ReadonlySet<string>;
};

type ResolveOptions<Value> = {
	expectedValueDescription: string;
	isValid: (value: Value) => boolean;
	propName: string;
} & FormatOption<Value>;

/** `String` formats strings and numbers. Any other value needs its own `format`. */
type FormatOption<Value> = [Value] extends [string | number]
	? { format?: (value: Value) => string }
	: { format: (value: Value) => string };

/**
 * Applies classes and inline CSS variables for a responsive value built with
 * `defineResponsiveProperty`. An invalid breakpoint value is reported and skipped, so the previous
 * valid breakpoint still applies.
 */
export function resolveResponsiveCssProperty<Value>(
	value: ResponsivePropValue<Value>,
	property: ResponsiveCssProperty,
	options: ResolveOptions<Value>,
): StyleProps {
	const format: (value: Value) => string = options.format ?? String;
	const classNames: Array<string> = [];
	const styleVars: Record<string, string> = {};

	for (const [condition, conditionValue] of conditionEntries<Value>(value)) {
		if (!Object.hasOwn(property.classes, condition)) continue;
		const className = property.classes[condition];
		const cssVar = property.vars[condition];
		if (!className || !cssVar || conditionValue == null) continue;
		if (!options.isValid(conditionValue)) {
			reportInvalidValue(options.propName, options.expectedValueDescription, conditionValue);
			continue;
		}
		classNames.push(className);
		styleVars[cssVar] = format(conditionValue);
	}

	return { className: classNames.join(' '), style: assignInlineVars(styleVars) };
}

/**
 * Runtime rebuild for `defineSprinkles`. The function it returns replaces utility props with a
 * `className` and `style`, and passes other props through.
 */
export function createSprinklesFn(utilities: Record<string, Utility>): SprinklesFn {
	const properties = new Set(Object.keys(utilities));

	function sprinkles(props: object): StyleProps {
		const otherProps: Record<string, unknown> = {};
		const classNames: Array<string> = [];
		const styleVars: Record<string, string> = {};

		for (const [name, value] of Object.entries(props)) {
			const utility = properties.has(name) ? utilities[name] : undefined;
			if (!utility) {
				otherProps[name] = value;
				continue;
			}
			for (const [condition, conditionValue] of conditionEntries<unknown>(value)) {
				if (!isPopulated(conditionValue)) continue;
				if ('tokens' in utility) {
					const token = Object.hasOwn(utility.tokens, conditionValue)
						? utility.tokens[conditionValue]
						: undefined;
					const classes = token && utility.contexts[token.context];
					const rule =
						classes && Object.hasOwn(classes, condition) ? classes[condition] : undefined;
					if (!token || !rule) {
						reportInvalidValue(name, `one of ${Object.keys(utility.tokens).join(', ')}`, value);
						continue;
					}
					classNames.push(rule.className);
					for (const [index, cssVar] of rule.vars.entries()) {
						styleVars[cssVar] = token.values[index] ?? '';
					}
					continue;
				}
				const className = Object.hasOwn(utility.classes, condition)
					? utility.classes[condition]
					: undefined;
				const cssVar = utility.vars[condition];
				if (!className || !cssVar) {
					reportInvalidValue(
						name,
						`only ${Object.keys(utility.classes).join(', ')} as keys`,
						value,
					);
					continue;
				}
				classNames.push(className);
				styleVars[cssVar] = utility.scale?.[conditionValue] ?? `${conditionValue}`;
			}
		}

		return { ...otherProps, className: classNames.join(' '), style: assignInlineVars(styleVars) };
	}

	return Object.assign(sprinkles, { properties });
}

/**
 * The value for each condition, in authored order. An array is a direct value. Any other object is
 * keyed by breakpoint. Untyped callers can pass any key, so a condition may have no class.
 */
function conditionEntries<Value>(
	value: ResponsivePropValue<Value>,
): Array<[ResponsiveCondition, Value | null | undefined]> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return [['initial', value as Value]];
	}
	return Object.entries(value) as Array<[ResponsiveCondition, Value | null | undefined]>;
}

/**
 * Whether a utility value is set. Any other value counts as omitted, because its class without a
 * variable would reset the property or read an ancestor's variable.
 */
function isPopulated(value: unknown): value is number | string {
	return typeof value === 'number' || (typeof value === 'string' && value !== '');
}

function reportInvalidValue(propName: string, expected: string, received: unknown): void {
	// Report invalid styling values to the application developer.
	// oxlint-disable-next-line no-console
	console.error(
		`Invalid value provided to '${propName}'. Expected ${expected}. Received: ${JSON.stringify(received)}.`,
	);
}
