import type { CSSProperties } from 'react';
import { INTERACTION_STATE_LAYER_PROPERTY } from '../core/styles/interaction-state-layer.js';
import { vars } from '../theme/contract.css.js';

export { cx, pxToRem } from '../shared/utils/utils.js';

/**
 * Returns a theme-aware hover or pressed background layer for application-owned controls. Spread
 * the result into the state rule's style, and keep the element's resting `backgroundColor` for the
 * tint to compose over. Use it over surfaces and subtle fills, where the theme checks the tint. On a
 * solid fill, use that role's `solid.hover` or `solid.pressed` background instead. The result sets
 * `backgroundImage`, so it replaces a `controlFinish` on the same element.
 */
export function interactionState(state: 'hover' | 'pressed'): CSSProperties {
	return {
		backgroundImage: `linear-gradient(var(${INTERACTION_STATE_LAYER_PROPERTY}), var(${INTERACTION_STATE_LAYER_PROPERTY}))`,
		[INTERACTION_STATE_LAYER_PROPERTY]: vars.interaction.tint[state],
	} as CSSProperties;
}
