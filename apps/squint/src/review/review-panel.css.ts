import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import { SECTION_RADIUS } from '../styles/style-rules.js';

/**
 * The last block of the report, filled and rounded like the capture rows above it so it reads as
 * part of the same list. Its contents keep a readable measure.
 */
export const panel = style({
	borderRadius: SECTION_RADIUS,
});

globalStyle(`${panel} > *`, { maxInlineSize: '42rem' });

export const flagButton = style({
	inlineSize: '100%',
	justifyContent: 'flex-start',
	overflowWrap: 'anywhere',
	textAlign: 'start',
});

export const flagLabel = style({
	minInlineSize: 0,
	whiteSpace: 'normal',
});

export const overviewTrack = style({
	background: vars.color.border.decorative,
	blockSize: vars.space['4'],
});

export const overviewViewed = style({ background: vars.color.foreground.success.rest });

export const overviewFlagged = style({ background: vars.color.foreground.warning.rest });
