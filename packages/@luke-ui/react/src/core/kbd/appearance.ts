import type { StyleRule } from '@vanilla-extract/css';
import { vars } from '../../theme/contract.css.js';
import { surfaceStyle } from '../styles/surface.js';

/** A key chip. Its subdued surface sets its own foreground context, whatever surrounds it. */
export const kbdAppearance = {
	...surfaceStyle('surface.subdued'),
	alignItems: 'center',
	blockSize: 'fit-content',
	// The thicker bottom edge reads as the side of a key.
	borderBlockEndWidth: '2px',
	borderBlockStartWidth: vars.borderWidth.thin,
	borderColor: vars.color.border.decorative,
	borderRadius: vars.radius.detail,
	borderStyle: 'solid',
	borderInlineWidth: vars.borderWidth.thin,
	display: 'inline-flex',
	flexShrink: 0,
	fontFamily: vars.font.family.code,
	fontSize: '0.85em',
	fontWeight: vars.font.weight.body,
	inlineSize: 'fit-content',
	justifyContent: 'center',
	lineHeight: 1.4,
	// A chip wider than its container wraps instead of overflowing.
	maxInlineSize: '100%',
	minInlineSize: '1.75em',
	overflowWrap: 'break-word',
	paddingBlock: '0.1em',
	paddingInline: '0.4em',
	textAlign: 'center',
	verticalAlign: 'middle',
} as const satisfies StyleRule;
