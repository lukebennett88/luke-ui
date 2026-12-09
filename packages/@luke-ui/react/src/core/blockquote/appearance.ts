import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';

/**
 * A quotation is set apart by a full-height accent rule and a generous indent. The rule is the
 * strong accent border, so it clears the 3:1 contrast a boundary needs in both modes.
 */
export const blockquoteAppearance = {
	borderInlineStart: `${vars.borderWidth.thick} solid ${vars.color.border.accent.strong}`,
	// Trimmed text leaves the box as tall as the letters, so the block padding gives the rule room.
	paddingBlock: vars.space['8'],
	paddingInlineStart: vars.space['24'],
} as const satisfies StyleRule;
