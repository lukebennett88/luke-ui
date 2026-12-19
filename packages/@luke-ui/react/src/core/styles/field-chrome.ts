import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';
import { focusRing } from './focus-ring.js';
import { surfaceFill, surfaceStyle } from './surface.js';

/**
 * The state selectors of the element that draws a field's chrome. Each is a full selector that
 * refers to that element with `&`, such as the ones `composeInputStateSelectors` returns.
 */
interface FieldChromeStates {
	/** The element is disabled. */
	disabled: string;
	/** The element should draw the focus ring. */
	focus: string;
	/** The pointer is over an enabled, editable element. */
	hover: string;
	/** The field is invalid. */
	invalid: string;
	/** The field can be read but not changed. Omit it for a control that has no such state. */
	readOnly?: string;
}

// The well sits half a step from the base surface toward the subdued one. A full step read heavier
// than a flat field, and the border cannot carry the difference: `border.control.*` already sits at
// the 3:1 floor against every surface. The mix lies between two surfaces that the compiler gates
// for text, placeholder, and border contrast, so every one of those pairs holds. The pairing
// publishes the mixed fill, because a low Button inside the field paints it.
const wellFill = `color-mix(in oklab, ${vars.color.background.surface.subdued} 50%, ${vars.color.background.surface.base})`;
const subduedSurface = surfaceStyle('surface.subdued');
const recessedSurface = {
	...subduedSurface,
	backgroundColor: wellFill,
	vars: { ...subduedSurface.vars, [surfaceFill.rest]: wellFill },
};
const flushSurface = surfaceStyle('surface.base');

/**
 * The well every field control draws: the Text Input control, the Combobox control, and a
 * standalone input. A field is recessed, so it takes the well fill, the recessed finish, the inset
 * shadow, and the resting control border. A theme with no shadows or finishes still separates it
 * through the fill and the border. Raised is for acting, so a Select trigger, which is a button,
 * does not draw this.
 *
 * The anatomy keeps its own layout, typography, and cursor. Its recipe spreads this into the slot
 * that draws the chrome and merges any selector of its own into `selectors`.
 *
 * - Hover paints `border.control.hover`, never while read-only or disabled.
 * - Focus adds the ring and leaves the border alone.
 * - Invalid comes last, so its danger border and inset ring survive hover, focus, and read-only.
 *   The ring thickens the border without moving the box, so the cue is not colour alone.
 * - Read-only comes up flush: the base surface, no finish or inset shadow, and the resting border.
 */
export function fieldChrome(states: FieldChromeStates) {
	const { disabled, focus, hover, invalid, readOnly } = states;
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
					[focus]: { outlineColor: 'Highlight' },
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
			[focus]: focusRing(),
			[hover]: { borderColor: vars.color.border.control.hover },
			...(readOnly === undefined
				? {}
				: { [readOnly]: { ...flushSurface, backgroundImage: 'none', boxShadow: 'none' } }),
			[invalid]: {
				borderColor: vars.color.border.danger.strong,
				boxShadow: `inset 0 0 0 1px ${vars.color.border.danger.strong}`,
			},
		},
	} as const satisfies StyleRule;
}
