import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { specimenStage } from './specimen-surface.js';

/** The frame owns the example's vertical rhythm. */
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

/** The 8px end padding keeps the action's focus ring clear of the frame's rounded corner. */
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
 * tall as its capitals, so the padding keeps the ellipsis clip from cutting descenders. The
 * matching negative margin keeps the header's height.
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

export const actions = style({
	'@layer': {
		components: {
			display: 'flex',
			flexShrink: 0,
		},
	},
});

export const stageLoading = style({
	'@layer': {
		components: {
			...specimenStage,
		},
	},
});
