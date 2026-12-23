/** Adaptive hover and pressed treatment for controls whose fill must stay visible over varying
 * backgrounds. One registered `<color>` layer is painted over the control fill. The theme supplies
 * one tint pair per mode; this helper only applies CSS.
 */

import { vars } from '../../theme/contract.css.js';
import { interactionStateLayer } from './state-layer.css.js';

function stateLayerValue(value: string) {
	return {
		vars: {
			[interactionStateLayer]: value,
		},
	};
}

/** Sets the registered state layer to the theme's tint for `state`. */
export function adaptiveStateLayer(state: keyof typeof vars.interaction.tint) {
	return stateLayerValue(vars.interaction.tint[state]);
}
