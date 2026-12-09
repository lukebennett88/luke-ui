import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { specimenStage } from './specimen-surface.js';

/**
 * The frame owns the example's vertical rhythm: 32px from the paragraph above and 48px to the next
 * block. Text trimming makes these the visible gaps, so they read as written.
 */
export const frame = style({
	'@layer': {
		components: {
			isolation: 'isolate',
			marginBlockEnd: vars.space['48'],
			marginBlockStart: vars.space['32'],
			overflow: 'hidden',
		},
	},
});

/**
 * The header names the example. The small "Open in playground" button sits 8px from the header's
 * top, bottom, and end edges, so the gap to the top equals the gap to the right and its focus ring
 * clears the frame's rounded corner.
 */
export const header = style({
	'@layer': {
		components: {
			alignItems: 'center',
			backgroundColor: vars.color.background.surface.base,
			columnGap: vars.space['8'],
			display: 'flex',
			paddingBlock: vars.space['8'],
			paddingInlineEnd: vars.space['8'],
			paddingInlineStart: vars.space['16'],
		},
	},
});

/**
 * Long titles truncate before they push the actions off a narrow header. Trimmed text has a box as
 * tall as its capitals, so the ellipsis clip would cut descenders ("g", "p"). Padding gives them
 * room and the matching negative margin keeps the header's height.
 */
export const title = style({
	'@layer': {
		components: {
			flex: '1 1 auto',
			marginBlock: `calc(${vars.space['4']} * -1)`,
			minInlineSize: 0,
			overflow: 'hidden',
			paddingBlock: vars.space['4'],
			textOverflow: 'ellipsis',
			whiteSpace: 'nowrap',
		},
	},
});

/** The link keeps its width, so long titles truncate first. */
export const actions = style({
	'@layer': {
		components: {
			display: 'flex',
			flexShrink: 0,
		},
	},
});

/** The loading state paints the stage itself, as the loaded preview does. */
export const stageLoading = style({
	'@layer': {
		components: {
			...specimenStage,
		},
	},
});
