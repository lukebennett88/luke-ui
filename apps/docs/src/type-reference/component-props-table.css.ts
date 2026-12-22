import { vars } from '@luke-ui/react/theme';
import { style } from '../styles/layered-style.js';

// DS gap: Box fills cannot follow a state selector, and `backgroundColor` props lose to the
// disclosure trigger's reset. The trigger supplies the hover fill, so the expanded fill skips it.
export const groupButtonExpanded = style({
	selectors: {
		'&[aria-expanded="true"]:not(:hover)': {
			backgroundColor: vars.color.background.surface.subdued,
		},
	},
});
