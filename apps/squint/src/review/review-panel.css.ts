import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import { appVars } from '../styles/app-tokens.css.js';
import { focusRing, PHONE, SECTION_RADIUS } from '../styles/style-rules.js';

/**
 * The last block of the report, filled and rounded like the capture rows above it so it reads as
 * part of the same list. Its contents keep a readable measure.
 */
export const panel = style({
	background: vars.color.background.surface.subdued,
	borderRadius: SECTION_RADIUS,
	boxSizing: 'border-box',
	minInlineSize: 0,
	padding: vars.space['24'],
	scrollMarginBlockStart: `calc(${appVars.topBarHeight} + ${vars.space['16']})`,
	'@container': {
		[PHONE]: {
			padding: vars.space['16'],
		},
	},
});

globalStyle(`${panel} > *`, { maxInlineSize: '42rem' });

/** The heading row spans the block, so its action lines up with the rows' actions above. */
export const header = style({});

globalStyle(`${panel} > ${header}`, { maxInlineSize: 'none' });

export const statusLine = style({
	color: vars.color.foreground.secondary,
	margin: 0,
});

export const flagButton = style({
	inlineSize: '100%',
	justifyContent: 'flex-start',
	overflowWrap: 'anywhere',
	textAlign: 'start',
});

export const flagLabel = style({
	minInlineSize: 0,
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	whiteSpace: 'nowrap',
});

export const controlsForm = style({});

export const announcement = style([
	statusLine,
	{ selectors: { '&:empty': { position: 'absolute' } } },
]);

export const note = style({
	display: 'grid',
	gap: '6px',
});

export const noteLabel = style({
	fontWeight: vars.font.weight.label,
});

export const noteHint = style({
	color: vars.color.foreground.secondary,
	fontWeight: vars.font.weight.body,
});

/** Luke UI has no multi-line field, so the note is a React Aria text area styled like its fields. */
export const textArea = style({
	background: vars.color.background.surface.base,
	border: `${vars.borderWidth.thin} solid ${vars.color.border.control.rest}`,
	borderRadius: vars.radius.control,
	boxSizing: 'border-box',
	color: vars.color.foreground.primary,
	font: 'inherit',
	inlineSize: '100%',
	lineHeight: 1.45,
	minBlockSize: '104px',
	paddingBlock: '10px',
	paddingInline: vars.space['12'],
	resize: 'vertical',
	selectors: {
		'&[data-hovered]': {
			borderColor: vars.color.border.control.hover,
		},
		'&[data-focused]': focusRing('-1px'),
		'&[aria-invalid="true"]': {
			borderColor: vars.color.border.danger.strong,
		},
		'&[data-disabled]': {
			opacity: vars.interaction.disabledOpacity,
		},
	},
	'@container': {
		[PHONE]: {
			// 16px keeps iOS from zooming into the field.
			fontSize: vars.font.body.fontSize,
			minBlockSize: '168px',
		},
	},
});

export const noteMeta = style({
	color: vars.color.foreground.secondary,
	minBlockSize: '20px',
});

export const error = style({
	color: vars.color.foreground.danger.rest,
});

export const actions = style({
	'@container': {
		[PHONE]: {
			display: 'grid',
			gridTemplateColumns: '1fr',
		},
	},
});

export const notes = style({
	margin: 0,
	paddingInlineStart: 0,
	listStyle: 'none',
});

export const overviewTitle = style({
	overflowWrap: 'anywhere',
});

export const overviewProgress = style({
	flexShrink: 0,
	fontVariantNumeric: 'tabular-nums',
});

export const overviewTrack = style({
	background: vars.color.border.decorative,
	blockSize: vars.space['4'],
	borderRadius: vars.radius.full,
	display: 'flex',
	overflow: 'hidden',
});

export const overviewViewed = style({ background: vars.color.foreground.success.rest });

export const overviewFlagged = style({ background: vars.color.foreground.warning.rest });

globalStyle(`${panel}[data-in-dialog]`, {
	background: 'transparent',
	borderRadius: 0,
	padding: 0,
});

globalStyle(`${panel}[data-in-dialog] .${notes}`, {
	maxBlockSize: '8rem',
	overflowY: 'auto',
});

globalStyle(`${panel}[data-in-dialog] .${controlsForm}`, { gap: vars.space['12'] });

globalStyle(`${panel}[data-in-dialog] .${textArea}`, { minBlockSize: '72px' });
