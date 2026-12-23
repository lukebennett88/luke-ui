import type { CSSProperties } from 'react';
import { INTERACTION_STATE_LAYER_PROPERTY } from '../core/styles/interaction-state-layer.js';
import { vars } from '../theme/contract.css.js';

export { cx, pxToRem } from '../shared/utils/utils.js';

/**
 * Returns a theme-aware hover or pressed background layer for application-owned controls. Spread
 * the result into the state rule's style, and retain the element's resting `backgroundColor` so the
 * tint composes over transparent and opaque fills.
 */
export function interactionState(state: 'hover' | 'pressed'): CSSProperties {
	return {
		backgroundImage: `linear-gradient(var(${INTERACTION_STATE_LAYER_PROPERTY}), var(${INTERACTION_STATE_LAYER_PROPERTY}))`,
		[INTERACTION_STATE_LAYER_PROPERTY]: vars.interaction.tint[state],
	} as CSSProperties;
}
