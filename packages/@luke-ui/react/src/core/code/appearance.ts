import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';
import { surfaceStyle } from '../styles/surface.js';

export const codeAppearance = {
	// A faint neutral fill and no border, so a paragraph with many `code` runs does not fill with
	// outlines. The fill sets its own foreground context, so code on a solid fill reads the neutral
	// hierarchy rather than the solid's on-solid colour.
	...surfaceStyle('neutral.subtle'),
	borderRadius: vars.radius.detail,
	fontFamily: vars.font.family.code,
	// Monospace reads large at the same nominal size. Use `em` so the correction tracks the
	// inherited size.
	fontSize: '0.9em',
	paddingBlock: '0.1em',
	paddingInline: '0.3em',
} as const satisfies StyleRule;
