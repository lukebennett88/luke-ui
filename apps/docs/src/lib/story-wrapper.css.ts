import { breakpoints, vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

/**
 * Default preview height. It sits in `base`, below the `components` layer, so a host such as the
 * playground preview runner can still reset it, as it could when this was a Box utility.
 */
export const minimumHeight = style({
	'@layer': {
		base: {
			minBlockSize: '6rem',
		},
	},
});

/** A narrow preview for single-column forms and short text. Example source needs no width wrapper. */
export const narrowPreview = style({
	'@layer': {
		base: {
			maxInlineSize: '20rem',
		},
	},
});

/**
 * Specimen stage in the docs. The surface is the host's, so the wrapper is transparent. The block
 * start inset leaves room for the toolbar at the stage's top inline-end corner. The unnamed
 * `@container` query measures the preview canvas, so a stage resized narrow on desktop pads like a
 * phone does.
 */
export const stage = style({
	'@layer': {
		components: {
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
		},
	},
});

/** Single specimens sit in the middle of the stage on both axes. */
export const stageCentered = style({
	'@layer': {
		components: {
			alignItems: 'center',
			justifyContent: 'center',
		},
	},
});

/**
 * Forms and stacks read from the inline start. The auto block margins centre short content without
 * changing how its children lay out, which a flex or grid wrapper would.
 */
export const stageFlowInner = style({
	'@layer': {
		components: {
			marginBlock: 'auto',
			minInlineSize: 0,
		},
	},
});
