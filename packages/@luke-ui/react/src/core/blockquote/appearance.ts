import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';

/** The rule uses the strong accent border, so it clears the 3:1 contrast a boundary needs. */
export const blockquoteAppearance = {
	borderInlineStart: `${vars.borderWidth.thick} solid ${vars.color.border.accent.strong}`,
	// Trimmed text makes the box as tall as the letters, so block padding gives the rule room.
	paddingBlock: vars.space['8'],
	paddingInlineStart: vars.space['24'],
} as const satisfies StyleRule;
