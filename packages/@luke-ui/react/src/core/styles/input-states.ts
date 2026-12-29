/**
 * State selectors for field controls. Each entry matches any element in that state, and adds no
 * specificity, so a recipe orders its states by source order.
 */
type InputStates = Record<'disabled' | 'focusWithin' | 'hover' | 'invalid' | 'readOnly', string>;

/**
 * A React Aria `Group` around one `input`. The group publishes its field's state as data attributes.
 * A `TextInputControl` can also stand outside a field, where only its input knows the state, so the
 * `:has()` probes cover that case.
 *
 * `invalid` is deliberately not `:has(:invalid)`: native `:invalid` matches an empty required input
 * from first render, while `aria-invalid` stays unset until validation runs. `readOnly` is scoped to
 * `input` because bare `:read-only` matches any non-editable element, such as a prefix.
 */
const groupStates: InputStates = {
	disabled: '[data-disabled="true"], :has(input:is(:disabled, [aria-disabled="true"]))',
	focusWithin: ':focus-within',
	hover: ':hover',
	invalid: '[data-invalid="true"], :has(input[aria-invalid="true"])',
	readOnly: '[data-readonly="true"], :has(input:read-only)',
};

/** A bare `<input>`, which carries its own state. */
const inputStates: InputStates = {
	disabled: ':disabled, [data-disabled="true"], [aria-disabled="true"]',
	focusWithin: ':focus',
	hover: ':hover',
	invalid: '[data-invalid="true"], [aria-invalid="true"]',
	readOnly: ':read-only, [data-readonly="true"]',
};

/** Composes the field-state selectors for a control drawn by a `group` or by a bare `input`. */
export function composeInputStateSelectors(element: 'group' | 'input') {
	const states = element === 'group' ? groupStates : inputStates;
	const notDisabled = `:not(:where(${states.disabled}))`;

	return {
		disabled: `&:where(${states.disabled})`,
		focusWithin: `&:where(${states.focusWithin})${notDisabled}`,
		// Read-only and disabled controls give no hover feedback. Focus does not suppress it: focus
		// draws its own ring and leaves the border to hover.
		hover: `&:where(${states.hover}):not(:where(${states.disabled}, ${states.readOnly}))`,
		invalid: `&:where(${states.invalid})${notDisabled}`,
		readOnly: `&:where(${states.readOnly})${notDisabled}`,
	};
}

/** Only explicit disabled attrs; avoids `:has()` matching an ancestor that contains any disabled input on the page. */
const descendantDisabledState = '[data-disabled="true"], [aria-disabled="true"]';

/** Selector for parts styled by a disabled ancestor (prefixes, suffixes, triggers). */
export const descendantDisabledSelector = `:where(${descendantDisabledState}) &`;
