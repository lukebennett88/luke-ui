import { breakpoints } from '@luke-ui/react/theme';
import { pxToRem } from '@luke-ui/react/utils';
import { style } from '@vanilla-extract/css';

// The unnamed query measures the nearest size container, like responsive Box values.
export const sidebar = style({
	inlineSize: '100%',
	'@container': {
		[`(inline-size >= ${breakpoints.bp768}px)`]: {
			inlineSize: pxToRem(244),
		},
	},
});
