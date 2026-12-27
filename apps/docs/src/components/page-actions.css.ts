import { vars } from '@luke-ui/react/theme';
import { style } from '../styles/layered-style.js';

/**
 * Low-prominence buttons keep their padding, so the negative margin lines the first icon up with
 * the text above.
 */
export const row = style({
	alignItems: 'center',
	columnGap: vars.space['4'],
	display: 'flex',
	flexWrap: 'wrap',
	marginInlineStart: `calc(${vars.space['12']} * -1)`,
	rowGap: vars.space['4'],
});

/** Copy feedback beside the trigger. It stays mounted so assistive technology announces changes. */
export const status = style({
	paddingInline: vars.space['12'],
	selectors: {
		'&:empty': {
			padding: 0,
		},
	},
});
