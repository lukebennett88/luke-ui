import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

export const clip = style({
	'@layer': {
		components: {
			overflow: 'clip',
		},
	},
});

export const exampleCode = style({
	'@layer': {
		components: {
			borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
		},
	},
});

// At 320px with 200% text, a long word in a heading can be wider than the column. Hyphenate where
// the browser can, rather than breaking the word with no hyphen.
export const heading = style({
	'@layer': {
		components: {
			hyphens: 'auto',
		},
	},
});
