/** Adaptive hover and pressed treatment for controls whose fill must stay visible over varying
 * backgrounds. One registered `<color>` layer is painted over the control fill. The theme supplies
 * one tint pair per mode; this helper only applies CSS.
 */

import * as interactionTints from '../../theme/interaction-tint-vars.js';
import { interactionStateLayer } from './state-layer.css.js';

function stateLayerValue(value: string) {
	return {
		vars: {
			[interactionStateLayer]: value,
		},
	};
}

/** Sets the registered state layer to the theme's tint for `state`. */
export function adaptiveStateLayer(state: interactionTints.InteractionTintState) {
	return stateLayerValue(`var(${interactionTints.interactionTintVarName(state)})`);
}

/**
 * A standard Button's layer at rest: half the hover tint in light mode, where `neutral.subtle` alone
 * almost matches the surfaces around it, and none in dark mode. It is always fainter than the hover
 * tint, so the compiler's text contrast gate for hover covers it in every theme.
 */
export const restingStateLayer = `light-dark(color-mix(in srgb, var(${interactionTints.interactionTintVarName('hover')}) 50%, transparent), transparent)`;
