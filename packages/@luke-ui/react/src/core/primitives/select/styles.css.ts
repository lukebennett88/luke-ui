import { vars } from '../../../theme/contract.css.js';
import { FONT_METRIC_SCALE } from '../../../theme/font-metric-scale.js';
import { iconSizeVars } from '../../icon/icon-sizing.js';
import { FIELD_CONTROL_ICON_SIZE } from '../../sizing/control-size.js';
import { fieldChrome } from '../../styles/field-chrome.js';
import { descendantDisabledSelector } from '../../styles/input-states.js';
import { pressFeedback } from '../../styles/press-feedback.js';
import { recipe } from '../../styles/recipe.js';
import type { SlottedConfigInput } from '../../styles/recipe.js';

const notDisabled = ':not([data-disabled="true"])';

// The trigger is a button, so React Aria's data attributes carry its state. Invalid is on the root.
// An open trigger keeps the hover border while the popover covers the pointer.
const chrome = fieldChrome({
	disabled: '&[data-disabled="true"]',
	focus: `&[data-focus-visible="true"]${notDisabled}`,
	hover: `&:is([data-hovered="true"], [aria-expanded="true"])${notDisabled}`,
	invalid: `[data-invalid="true"] &${notDisabled}`,
});

/**
 * Raw slotted config for the Select primitives.
 *
 * Slots: `root` (the `SelectRoot` element), `trigger` (the button that draws the control chrome),
 * `value` (the selected value or placeholder), and `indicator` (the chevron). The listbox, item,
 * and popover surfaces come from the combobox recipe.
 *
 * The trigger draws the same well as a text input, `fieldChrome`, so a form's fields share one look.
 */
const selectConfig = {
	slots: {
		root: {
			minInlineSize: 0,
		},
		trigger: {
			...chrome,
			alignItems: 'center',
			display: 'inline-flex',
			fontFamily: vars.font.family.body,
			fontWeight: vars.font.weight.body,
			gap: vars.space['8'],
			inlineSize: '100%',
			isolation: 'isolate',
			letterSpacing: FONT_METRIC_SCALE[16].letterSpacing,
			lineHeight: FONT_METRIC_SCALE[16].lineHeight,
			margin: 0,
			minInlineSize: 0,
			// The ring follows React Aria's focus-visible signal, so the native ring cannot draw a
			// second one where the two disagree.
			outline: 'none',
			paddingBlock: 0,
			textAlign: 'start',
			...pressFeedback,
		},
		value: {
			color: vars.color.foreground.primary,
			flex: 1,
			minInlineSize: 0,
			overflow: 'hidden',
			textOverflow: 'ellipsis',
			whiteSpace: 'nowrap',

			selectors: {
				'&[data-placeholder="true"]': { color: vars.color.foreground.placeholder },
				[descendantDisabledSelector]: { color: vars.color.foreground.disabled },
			},
		},
		indicator: {
			alignItems: 'center',
			color: vars.color.foreground.secondary,
			display: 'inline-flex',
			flexShrink: 0,
			transition: `rotate ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
			'@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },

			selectors: {
				'&[data-open="true"][data-default="true"]': { rotate: '180deg' },
				[descendantDisabledSelector]: { color: vars.color.foreground.disabled },
			},
		},
	},
	defaultVariants: { size: 'medium' },
	variants: {
		size: {
			medium: {
				trigger: {
					blockSize: vars.controlSize['40'],
					fontSize: FONT_METRIC_SCALE[16].fontSize,
					paddingInline: vars.space['12'],
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.medium),
				},
			},
			small: {
				trigger: {
					blockSize: vars.controlSize['32'],
					fontSize: FONT_METRIC_SCALE[14].fontSize,
					letterSpacing: FONT_METRIC_SCALE[14].letterSpacing,
					lineHeight: FONT_METRIC_SCALE[14].lineHeight,
					paddingInline: vars.space['8'],
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.small),
				},
			},
		},
	},
} as const satisfies SlottedConfigInput;

/**
 * Slotted recipe for the Select primitives. Internal — not exported from a public entrypoint.
 *
 * `selectRecipe({ size }).root() / .trigger() / .value() / .indicator()`.
 */
export const selectRecipe = recipe(selectConfig);

/** Allowed `size` values for the Select primitives. */
export type SelectSize = keyof typeof selectConfig.variants.size;
