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
 * The header names the example. The small buttons sit 8px from the header's top, bottom, and end
 * edges, so their focus rings clear the frame's rounded corner.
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

/** Long titles truncate before they push the actions off a narrow header. */
export const title = style({
	'@layer': {
		components: {
			flex: '1 1 auto',
			minInlineSize: 0,
			overflow: 'hidden',
			textOverflow: 'ellipsis',
			whiteSpace: 'nowrap',
		},
	},
});

export const actions = style({
	'@layer': {
		components: {
			alignItems: 'center',
			columnGap: vars.space['8'],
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
