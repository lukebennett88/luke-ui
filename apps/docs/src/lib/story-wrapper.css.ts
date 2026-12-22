import { breakpoints, vars } from '@luke-ui/react/theme';
import { baseStyle, style } from '../styles/layered-style.js';

/**
 * Default preview height. It sits in `base`, below the `components` layer, so a host such as the
 * playground preview runner can still reset it, as it could when this was a Box utility.
 */
export const minimumHeight = baseStyle({
	minBlockSize: '6rem',
});

/** A narrow preview for single-column forms and short text. Example source needs no width wrapper. */
export const narrowPreview = baseStyle({
	maxInlineSize: '20rem',
});

/**
 * The host paints the surface, so the stage is transparent. The unnamed `@container` query measures
 * the preview canvas, so a stage resized narrow on desktop pads like a phone does.
 */
export const stage = style({
	boxSizing: 'border-box',
	display: 'flex',
	flexDirection: 'column',
	minBlockSize: '11rem',
	paddingBlock: vars.space['40'],
	paddingInline: vars.space['24'],
	'@container': {
		[`(inline-size >= ${breakpoints.bp640}px)`]: {
			paddingInline: vars.space['40'],
		},
	},
});

export const stageCentered = style({
	alignItems: 'center',
	justifyContent: 'center',
});

/** Auto block margins centre short content without changing how its children lay out. */
export const stageFlowInner = style({
	marginBlock: 'auto',
	minInlineSize: 0,
});
