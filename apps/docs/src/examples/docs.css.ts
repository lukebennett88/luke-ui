import { style } from '@vanilla-extract/css';

/** The stage width below which a comparison row stacks, as it does on a 390px screen. */
const STACKS_BELOW = '28rem';

/**
 * The nearest size container is the example stage's canvas, so a narrowed desktop stage stacks like
 * a phone.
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
