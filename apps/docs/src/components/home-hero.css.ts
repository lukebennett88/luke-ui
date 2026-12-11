import { breakpoints, vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

// At 320px with 200% text, a long word in the heading would otherwise break without a hyphen.
export const title = style({
	'@layer': {
		components: {
			hyphens: 'auto',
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
			// In two columns the command fills the right column, so it lines up with the cards below.
			'@container': {
				[`(inline-size >= ${breakpoints.bp1024}px)`]: { maxInlineSize: 'none' },
			},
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
