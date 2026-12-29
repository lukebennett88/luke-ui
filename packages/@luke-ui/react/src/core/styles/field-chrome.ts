import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';
import { focusRing } from './focus-ring.js';
import type { composeInputStateSelectors } from './input-states.js';
import { surfaceFill, surfaceFillStyle, surfaceStyle } from './surface.js';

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

		// Invalid sits last so it beats read-only and hover. The field's error message carries the
		// non-colour cue, so the border keeps its width and only takes the danger colour.
		selectors: {
			[disabled]: { cursor: 'not-allowed', opacity: vars.interaction.disabledOpacity },
			[focusWithin]: focusRing(),
			[hover]: { borderColor: vars.color.border.control.hover },
			[readOnly]: {
				...surfaceFillStyle('surface.base'),
				backgroundImage: 'none',
				boxShadow: 'none',
			},
			[invalid]: { borderColor: vars.color.border.danger.strong },
		},
	} as const satisfies StyleRule;
}
