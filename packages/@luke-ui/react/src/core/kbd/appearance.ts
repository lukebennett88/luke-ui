import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';
import { surfaceStyle } from '../styles/surface.js';

/**
 * A key cap. Its subdued surface sets its own foreground context, whatever surrounds it, and a
 * heavier bottom edge reads as the key's thickness.
 */
export const kbdAppearance = {
	...surfaceStyle('surface.subdued'),
	alignItems: 'center',
	blockSize: 'fit-content',
	borderBlockEndWidth: '2px',
	borderColor: vars.color.border.decorative,
	borderRadius: vars.radius.detail,
	borderStyle: 'solid',
	borderWidth: vars.borderWidth.thin,
	display: 'inline-flex',
	flexShrink: 0,
	fontFamily: vars.font.family.code,
	fontSize: '0.85em',
	fontWeight: vars.font.weight.body,
	inlineSize: 'fit-content',
	justifyContent: 'center',
	lineHeight: 1.4,
	minInlineSize: '1.75em',
	paddingBlock: '0.1em',
	paddingInline: '0.4em',
	verticalAlign: 'middle',
	whiteSpace: 'nowrap',
} as const satisfies StyleRule;
