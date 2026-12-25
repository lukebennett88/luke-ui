import { vars } from '@luke-ui/react/theme';
import { overlayMotion } from './overlay-motion.js';

/** A popover that opens below its trigger, so it settles down from just above. */
export const popoverSurface = overlayMotion({
	hidden: { opacity: 0, translate: '0 -4px' },
	properties: ['opacity', 'translate'],
	rule: {
		backgroundColor: vars.color.background.surface.raised,
		border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
		borderRadius: vars.radius.surface,
		boxShadow: vars.shadow.floating,
		translate: 'none',
		zIndex: 50,
	},
});
