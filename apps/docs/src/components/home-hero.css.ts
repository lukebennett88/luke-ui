import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

export const hero = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['32'],
			maxInlineSize: '60rem',
		},
	},
});

export const title = style({
	'@layer': {
		components: {
			fontSize: `clamp(2rem, 14cqi, ${vars.font.display.fontSize})`,
			textWrap: 'balance',
		},
	},
});

export const lead = style({
	'@layer': {
		components: {
			maxInlineSize: '38rem',
			textWrap: 'pretty',
			'@container': {
				'(inline-size < 26rem)': { maxInlineSize: '20.5rem' },
			},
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
			maxInlineSize: '34rem',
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

export const actions = style({
	'@layer': {
		components: {
			display: 'flex',
			flexWrap: 'wrap',
			gap: vars.space['12'],
		},
	},
});
