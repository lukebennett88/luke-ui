import { createGlobalVar } from '@vanilla-extract/css';
import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';
import { focusRing } from './focus-ring.js';
import type { composeInputStateSelectors } from './input-states.js';
import { surfaceFill, surfaceStyle } from './surface.js';

// Half a step from the base surface toward the subdued one, because a full step reads heavier than a
// flat field. The compiler gates text, placeholder, and border contrast on both ends, so the mix
// holds too. The pairing publishes the fill, because a low Button inside the field paints it.
const wellFill = `color-mix(in oklab, ${vars.color.background.surface.subdued} 50%, ${vars.color.background.surface.base})`;
const subduedSurface = surfaceStyle('surface.subdued');
const recessedSurface = {
	...subduedSurface,
	backgroundColor: wellFill,
	vars: { ...subduedSurface.vars, [surfaceFill.rest]: wellFill },
};

/** The ring an invalid field draws inside its border. Unset on a valid field. */
export const fieldInvalidRing = createGlobalVar('luke-internal-field-invalid-ring');

/**
 * The recessed well every text-entry control draws. A recipe spreads it into the element that draws
 * the chrome, and keeps its own layout and typography. See "Shared input-state selectors" in
 * `docs/STYLING.md` for the state model.
 */
export function fieldChrome(states: ReturnType<typeof composeInputStateSelectors>) {
	const { disabled, focusWithin, hover, invalid, readOnly } = states;
	return {
		'@media': {
			'(forced-colors: active)': {
				backgroundColor: 'Field',
				backgroundImage: 'none',
				borderColor: 'FieldText',
				boxShadow: 'none',
				color: 'FieldText',
				forcedColorAdjust: 'auto',
				selectors: {
					[disabled]: { borderColor: 'GrayText', color: 'GrayText', opacity: 1 },
					[focusWithin]: { outlineColor: 'Highlight' },
				},
			},
		},
		...recessedSurface,
		backgroundImage: vars.controlFinish.recessed,
		borderColor: vars.color.border.control.rest,
		borderRadius: vars.radius.control,
		borderStyle: 'solid',
		borderWidth: vars.borderWidth.thin,
		boxShadow: vars.shadow.inset,
		transitionDuration: vars.motion.feedback.duration,
		transitionProperty: 'background-color, border-color, box-shadow, color',
		transitionTimingFunction: vars.motion.feedback.easing,

		// Invalid sits last so it beats read-only and hover.
		selectors: {
			[disabled]: { cursor: 'not-allowed', opacity: vars.interaction.disabledOpacity },
			[focusWithin]: focusRing(),
			[hover]: { borderColor: vars.color.border.control.hover },
			[readOnly]: {
				...surfaceStyle('surface.base'),
				backgroundImage: 'none',
				boxShadow: 'none',
			},
			[invalid]: {
				borderColor: vars.color.border.danger.strong,
				boxShadow: fieldInvalidRing,
				vars: { [fieldInvalidRing]: `inset 0 0 0 1px ${vars.color.border.danger.strong}` },
			},
		},
	} as const satisfies StyleRule;
}
