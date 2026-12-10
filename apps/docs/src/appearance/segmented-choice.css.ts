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
const TRACK_GAP = vars.space['4'];

/** Set inline on the track. The indicator reads them to find the selected segment. */
export const selectedIndexProperty = '--segmented-choice-selected-index';
export const segmentCountProperty = '--segmented-choice-segment-count';

const selectedIndex = `var(${selectedIndexProperty})`;
const segmentCount = `var(${segmentCountProperty})`;

// The distance to the next segment: one segment, which is the indicator itself, and one gap.
const SEGMENT_PITCH = `(100% + ${TRACK_GAP})`;

// What one segment takes of the track's length, after the padding and the gaps between segments.
const SEGMENT_SHARE = `calc((100% - 2 * ${TRACK_PADDING} - (${segmentCount} - 1) * ${TRACK_GAP}) / ${segmentCount})`;
const TRACK_FILL = `calc(100% - 2 * ${TRACK_PADDING})`;

// Only after the first choice, so a stored selection that arrives with hydration, or a popover that
// opens on its current choice, never slides in. Reduced motion drops the slide and keeps the colour.
const ANIMATED_TRACK = '[data-animated]';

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
			gap: TRACK_GAP,
			padding: TRACK_PADDING,
			position: 'relative',
			'@container': {
				[stackedGroup]: { gridAutoFlow: 'row', gridAutoRows: '1fr' },
			},
		},
	},
});

// The selected segment's fill is a separate element that slides between segments, so a segment
// itself only changes its text colour.
export const indicator = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.raised,
			blockSize: TRACK_FILL,
			border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			borderRadius: SEGMENT_RADIUS,
			boxShadow: vars.shadow.resting,
			inlineSize: SEGMENT_SHARE,
			insetBlockStart: TRACK_PADDING,
			insetInlineStart: TRACK_PADDING,
			pointerEvents: 'none',
			position: 'absolute',
			translate: `calc(${selectedIndex} * ${SEGMENT_PITCH}) 0`,
			selectors: {
				// `translate` is physical, so the sign flips in RTL.
				'&:dir(rtl)': { translate: `calc(${selectedIndex} * -1 * ${SEGMENT_PITCH}) 0` },
			},
			'@container': {
				// Stacked, the segments run down the track, and so does the indicator.
				[stackedGroup]: {
					blockSize: SEGMENT_SHARE,
					inlineSize: TRACK_FILL,
					translate: `0 calc(${selectedIndex} * ${SEGMENT_PITCH})`,
				},
			},
			'@media': {
				// Forced colours drop fills and shadows, so a heavier border marks the selected segment.
				'(forced-colors: active)': { borderColor: 'Highlight', borderWidth: '2px' },
				'(prefers-reduced-motion: no-preference)': {
					selectors: {
						// A transition retargets from where the indicator is, so a quick second choice, or
						// a run of arrow keys, redirects the slide instead of restarting it.
						[`${track}${ANIMATED_TRACK} &`]: {
							transition: `translate ${vars.motion.enter.duration} ${vars.motion.enter.easing}`,
						},
					},
				},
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
			// Above the indicator, which paints first.
			position: 'relative',
			userSelect: 'none',
			whiteSpace: 'nowrap',
			'@media': {
				// Fingers need a bigger target than a pointer.
				'(pointer: coarse)': { minBlockSize: '2.5rem' },
				// Forced colours paint a transparent border, which would mark every segment as selected.
				'(forced-colors: active)': { borderColor: 'Canvas' },
			},
			selectors: {
				// Colour is kept under reduced motion, since it moves nothing.
				[`${track}${ANIMATED_TRACK} &`]: {
					transition: `color ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
				},
				'&[data-hovered]': { color: vars.color.foreground.primary },
				'&[data-selected]': { color: vars.color.foreground.primary },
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
