import { style } from '@vanilla-extract/css';

/** The stage width below which a comparison row stacks, as it does on a 390px screen. */
const STACKS_BELOW = '28rem';

/**
 * Variants stack into a column when the stage is narrow. The nearest size container is the example
 * stage's canvas, so a narrowed desktop stage stacks the same way a phone does.
 */
export const comparisonRow = style({
	'@layer': {
		components: {
			'@container': {
				[`(inline-size < ${STACKS_BELOW})`]: {
					flexDirection: 'column',
				},
			},
		},
	},
});
