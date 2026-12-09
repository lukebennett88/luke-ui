import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { specimenSurface } from './specimen-surface.js';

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

/** The stage holds the specimen and the toolbar that floats over its corner. */
export const stage = style({
	'@layer': {
		components: {
			position: 'relative',
		},
	},
});

/** The loading state paints the specimen surface itself, as the loaded preview does. */
export const stageLoading = style({
	'@layer': {
		components: {
			...specimenSurface,
		},
	},
});

export const toolbar = style({
	'@layer': {
		components: {
			alignItems: 'center',
			display: 'flex',
			gap: vars.space['4'],
			insetBlockStart: vars.space['8'],
			insetInlineEnd: vars.space['8'],
			position: 'absolute',
			// Above the resize grip, below overlays.
			zIndex: 11,
		},
	},
});
