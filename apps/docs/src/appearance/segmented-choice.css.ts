import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

const GROUP_CONTAINER = 'segmented-choice';

// Three icon segments need about 18rem across. A narrower group, such as the popover on a phone or
// at a large text size, stacks them, so no label breaks inside a word.
const stackedGroup = `${GROUP_CONTAINER} (inline-size < 18rem)`;

export const group = style({
	'@layer': {
		components: {
			containerName: GROUP_CONTAINER,
			containerType: 'inline-size',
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

const TRACK_PADDING = vars.space['4'];

// The segment sits inside the track's padding and border, so its corners are the track's, less that
// inset. Matching radii instead would pinch the gap at the corners.
const SEGMENT_RADIUS = `max(0px, calc(${vars.radius.control} - ${TRACK_PADDING} - ${vars.borderWidth.thin}))`;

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
			padding: TRACK_PADDING,
			'@container': {
				[stackedGroup]: { gridAutoFlow: 'row' },
			},
		},
	},
});

export const segment = style({
	'@layer': {
		components: {
			alignItems: 'center',
			border: `${vars.borderWidth.thin} solid transparent`,
			borderRadius: SEGMENT_RADIUS,
			color: vars.color.foreground.secondary,
			cursor: 'default',
			display: 'flex',
			fontSize: vars.font.label.fontSize,
			justifyContent: 'center',
			lineHeight: vars.font.label.lineHeight,
			minBlockSize: '2rem',
			outline: 'none',
			paddingInline: vars.space['8'],
			userSelect: 'none',
			whiteSpace: 'nowrap',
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
