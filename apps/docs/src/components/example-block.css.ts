import { vars } from '@luke-ui/react/theme';
import { style } from '../styles/layered-style.js';
import { specimenStage } from './specimen-surface.js';

export const frame = style({
	isolation: 'isolate',
	marginBlockEnd: vars.space['48'],
	marginBlockStart: vars.space['32'],
	overflow: 'hidden',
});

/**
 * The 8px end padding keeps the action's focus ring clear of the frame's rounded corner. The minimum
 * size fits a small Button and the block padding, so a header with no action is as tall as the rest.
 */
export const header = style({
	alignItems: 'center',
	backgroundColor: vars.color.background.surface.base,
	columnGap: vars.space['8'],
	display: 'flex',
	minBlockSize: `calc(${vars.controlSize['32']} + 2 * ${vars.space['8']})`,
	paddingBlock: vars.space['8'],
	paddingInlineEnd: vars.space['8'],
	paddingInlineStart: vars.space['16'],
});

/**
 * Trimmed text has a box only as tall as its capitals, so the padding stops the ellipsis clip
 * cutting descenders. The negative margin cancels it out.
 */
export const title = style({
	flex: '1 1 auto',
	marginBlock: `calc(${vars.space['4']} * -1)`,
	minInlineSize: 0,
	overflow: 'hidden',
	paddingBlock: vars.space['4'],
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
});

export const actions = style({
	display: 'flex',
	flexShrink: 0,
});

export const stageLoading = style({
	...specimenStage,
});
