import { breakpoints, vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

export const title = style({
	'@layer': {
		components: {
			hyphenateLimitChars: '11 4 4',
			hyphens: 'auto',
			overflowWrap: 'anywhere',
			'@container': {
				[`(inline-size < ${breakpoints.bp640}px)`]: {
					fontSize: vars.font.heading2.fontSize,
					// Keep heading1's line-height ratio so its em-based Capsize trims still fit.
					lineHeight: 48 / 44,
					textAlign: 'start',
				},
			},
		},
	},
});

export const intro = style({
	'@layer': {
		components: {
			'@container': {
				[`(inline-size < ${breakpoints.bp640}px)`]: {
					textAlign: 'start',
					textWrap: 'wrap',
				},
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
			textWrap: 'balance',
		},
	},
});
