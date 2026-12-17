import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

// Hyphenate only words that cannot share a line at 390px, not "components", which fits on its own
// line. At 320px with 200% text, a word that is still too wide breaks anywhere instead.
export const title = style({
	'@layer': {
		components: {
			hyphenateLimitChars: '11 4 4',
			hyphens: 'auto',
			overflowWrap: 'anywhere',
		},
	},
});

export const install = style({
	'@layer': {
		components: {
			alignItems: 'center',
			backgroundColor: vars.color.background.surface.subdued,
			border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			borderRadius: vars.radius.control,
			columnGap: vars.space['8'],
			display: 'flex',
			justifyContent: 'space-between',
			paddingBlock: vars.space['4'],
			paddingInlineEnd: vars.space['4'],
			paddingInlineStart: vars.space['16'],
		},
	},
});

export const command = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			fontFamily: vars.font.family.code,
			fontSize: vars.font.label.fontSize,
			minInlineSize: 0,
			overflowWrap: 'anywhere',
		},
	},
});
