import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';
import { focusRing } from './focus-ring.js';
import { surfaceStyle } from './surface.js';

/**
 * The state selectors of the element that draws a field's chrome. Each is a full selector that
 * begins with `&`, such as the ones `composeInputStateSelectors` returns.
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

// A field is recessed: the user enters something into it. It sits one step below the surface it
// stands on, which `surface.subdued` provides in both modes.
const recessedSurface = surfaceStyle('surface.subdued');
// A field that cannot be edited is not something to enter into, so it comes up flush with the page.
const flushSurface = surfaceStyle('surface.base');

/**
 * The well every field control draws: the Text Input control, the Combobox control, the Select
 * trigger, and a standalone input. Raised is for acting and recessed is for entering, so a field
 * takes a subdued fill, the recessed finish, the inset shadow, and the resting control border. A
 * theme with no shadows or finishes still separates it through the fill and the border.
 *
 * The anatomy keeps its own layout, typography, and cursor. Its recipe spreads this into the slot
 * that draws the chrome and merges any selector of its own into `selectors`.
 *
 * - Hover paints `border.control.hover`, never while read-only or disabled.
 * - Focus adds the ring and leaves the border alone.
 * - Invalid comes last, so its danger border and inset ring survive hover, focus, and read-only.
 *   The ring doubles the border without changing the box, and the cue does not rely on colour.
 * - Read-only drops the recess: the base surface, no finish or inset shadow, and the resting border.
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

		// Precedence: invalid beats read-only and hover. Focus only adds the ring, so it composes with
		// every state.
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
