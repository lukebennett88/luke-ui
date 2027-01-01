import { createVar } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';
import { MOTION_DURATION_SCALE } from '../../theme/motion.js';
import { style } from '../styles/layered-style.css.js';
import { overlayMotion } from '../styles/overlay-motion.js';
import { surfaceStyle } from '../styles/surface.js';
import { typeStyleFontDeclarations } from '../text/type-style-declarations.js';

// The tooltip starts this far from its resting place, on the side facing the trigger. React Aria
// publishes the resolved placement, so a flipped tooltip slides in from the flipped side.
const SLIDE_DISTANCE = '4px';
const slideVar = createVar();

const raisedSurface = surfaceStyle('surface.raised');

export const tooltip = style(
	overlayMotion({
		hidden: { opacity: 0, translate: slideVar },
		properties: ['opacity', 'translate'],
		// The slide is too short to carry the shared overlay durations, as in the Combobox popover.
		timing: {
			enter: { duration: MOTION_DURATION_SCALE[300], easing: vars.motion.enter.easing },
			exit: { duration: MOTION_DURATION_SCALE[200], easing: vars.motion.enter.easing },
		},
		rule: {
			...raisedSurface,
			...typeStyleFontDeclarations('caption'),
			borderColor: vars.color.border.decorative,
			borderRadius: vars.radius.control,
			borderStyle: 'solid',
			borderWidth: vars.borderWidth.thin,
			boxShadow: vars.shadow.floating,
			boxSizing: 'border-box',
			fontWeight: vars.font.weight.body,
			// React Aria positions the tooltip from its start edge, so an automatic size would shrink to
			// the space between that edge and the end of the page.
			inlineSize: 'max-content',
			maxInlineSize: `min(16rem, 100% - ${vars.space['24']})`,
			overflowWrap: 'break-word',
			paddingBlock: vars.space['4'],
			paddingInline: vars.space['8'],
			// Merged, not replaced, so the raised surface keeps its foreground resets.
			vars: { ...raisedSurface.vars, [slideVar]: `0 -${SLIDE_DISTANCE}` },
			selectors: {
				'&[data-placement="top"]': { vars: { [slideVar]: `0 ${SLIDE_DISTANCE}` } },
				'&[data-placement="left"]': { vars: { [slideVar]: `${SLIDE_DISTANCE} 0` } },
				'&[data-placement="right"]': { vars: { [slideVar]: `-${SLIDE_DISTANCE} 0` } },
			},
			'@media': {
				'(forced-colors: active)': {
					backgroundColor: 'Canvas',
					borderColor: 'CanvasText',
					boxShadow: 'none',
				},
			},
		},
	}),
);
