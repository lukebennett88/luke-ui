import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';

export const group = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['8'],
			minInlineSize: 0,
		},
	},
});

export const label = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			fontSize: vars.font.caption.fontSize,
			fontWeight: vars.font.weight.emphasis,
			lineHeight: vars.font.caption.lineHeight,
		},
	},
});

export const track = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.subdued,
			border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			borderRadius: vars.radius.control,
			display: 'grid',
			gridAutoColumns: 'minmax(0, 1fr)',
			gridAutoFlow: 'column',
			gap: vars.space['4'],
			padding: vars.space['4'],
		},
	},
});

export const segment = style({
	'@layer': {
		components: {
			alignItems: 'center',
			border: `${vars.borderWidth.thin} solid transparent`,
			borderRadius: vars.radius.control,
			color: vars.color.foreground.secondary,
			columnGap: vars.space['8'],
			cursor: 'default',
			display: 'flex',
			fontSize: vars.font.label.fontSize,
			justifyContent: 'center',
			lineHeight: vars.font.label.lineHeight,
			minBlockSize: '2rem',
			outline: 'none',
			paddingInline: vars.space['12'],
			userSelect: 'none',
			whiteSpace: 'nowrap',
			'@container': {
				'(inline-size < 16rem)': {
					display: 'grid',
					overflowWrap: 'anywhere',
					textAlign: 'center',
					paddingInline: vars.space['4'],
					whiteSpace: 'normal',
				},
			},
			'@media': {
				// Fingers need a bigger target than a pointer.
				'(pointer: coarse)': { minBlockSize: '2.5rem' },
				// Forced colours drop fills and shadows, so a border marks the selected segment.
				'(forced-colors: active)': {
					selectors: { '&[data-selected]': { borderColor: 'Highlight' } },
				},
			},
			selectors: {
				'&[data-hovered]': { color: vars.color.foreground.primary },
				'&[data-selected]': {
					backgroundColor: vars.color.background.surface.raised,
					borderColor: vars.color.border.decorative,
					boxShadow: vars.shadow.resting,
					color: vars.color.foreground.primary,
				},
				'&[data-focus-visible]': {
					outlineColor: vars.color.focus,
					outlineOffset: '1px',
					outlineStyle: 'solid',
					outlineWidth: '2px',
				},
			},
		},
	},
});

globalStyle(`${segment} > svg`, {
	'@layer': {
		components: {
			'@container': {
				'(inline-size < 16rem)': { display: 'none' },
			},
		},
	},
});
