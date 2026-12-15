import { breakpoints, vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { appVars } from '../styles/app-tokens.css.js';
import { SECTION_RADIUS } from '../styles/style-rules.js';

const NARROW = `(inline-size < ${breakpoints.bp640}px)`;
const rule = `${vars.borderWidth.thin} solid color-mix(in oklab, ${vars.color.border.decorative} 55%, ${vars.color.background.surface.raised})`;

export const sheet = style({
	background: vars.color.background.surface.raised,
	border: rule,
	borderRadius: SECTION_RADIUS,
	marginBlockStart: vars.space['24'],
});

const grid = {
	alignItems: 'center',
	display: 'grid',
	gap: vars.space['8'],
	gridTemplateColumns: 'minmax(7rem, 1fr) repeat(2, minmax(0, 1.24fr)) 7rem',
	paddingInline: vars.space['12'],
};

export const columns = style({
	...grid,
	background: vars.color.background.surface.subdued,
	borderStartEndRadius: SECTION_RADIUS,
	borderStartStartRadius: SECTION_RADIUS,
	color: vars.color.foreground.primary,
	fontSize: vars.font.caption.fontSize,
	fontWeight: vars.font.weight.heading,
	paddingBlock: vars.space['8'],
	'@container': { [NARROW]: { display: 'none' } },
});

export const columnDetail = style({
	color: vars.color.foreground.secondary,
	fontWeight: vars.font.weight.label,
	marginInlineStart: vars.space['4'],
});

export const statusHeading = style({ justifySelf: 'end' });

export const groupHeading = style({
	alignItems: 'baseline',
	background: vars.color.background.surface.subdued,
	borderBlockStart: rule,
	display: 'flex',
	flexWrap: 'wrap',
	fontSize: vars.font.label.fontSize,
	fontWeight: vars.font.weight.heading,
	gap: vars.space['8'],
	margin: 0,
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['12'],
});

export const groupCount = style({
	color: vars.color.foreground.secondary,
	fontSize: vars.font.caption.fontSize,
	fontWeight: vars.font.weight.label,
	fontVariantNumeric: 'tabular-nums',
});

export const row = style({
	...grid,
	borderBlockStart: rule,
	color: vars.color.foreground.primary,
	paddingBlock: vars.space['4'],
	textDecoration: 'none',
	selectors: {
		'&:focus-visible': { outlineOffset: '-2px', position: 'relative', zIndex: 1 },
		'&:active': { background: vars.color.background.accent.subtle },
	},
	'@container': {
		[NARROW]: {
			gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
			paddingBlock: vars.space['8'],
			paddingInline: vars.space['8'],
		},
	},
	'@media': {
		'(hover: hover)': {
			selectors: {
				'&:hover:not(:active)': {
					background: `color-mix(in oklab, ${vars.color.background.accent.subtle} 65%, ${vars.color.background.surface.raised})`,
				},
			},
		},
	},
});

export const captureLabel = style({
	display: 'grid',
	gap: '2px',
	minInlineSize: 0,
	'@container': { [NARROW]: { gridColumn: 1, gridRow: 1 } },
});

export const captureName = style({
	fontSize: vars.font.label.fontSize,
	fontWeight: vars.font.weight.heading,
	overflowWrap: 'anywhere',
});

export const captureDetail = style({
	color: vars.color.foreground.secondary,
	fontSize: vars.font.caption.fontSize,
	minBlockSize: '1lh',
	'@container': { [NARROW]: { lineHeight: vars.font.caption.lineHeight } },
});

export const preview = style({
	alignItems: 'stretch',
	background: appVars.stage,
	blockSize: '3.625rem',
	border: rule,
	borderRadius: vars.radius.detail,
	display: 'flex',
	minInlineSize: 0,
	overflow: 'hidden',
	position: 'relative',
	'@container': {
		[NARROW]: {
			blockSize: '4.75rem',
			display: 'grid',
			gridAutoColumns: 'minmax(0, 1fr)',
			gridAutoFlow: 'column',
			gridTemplateRows: 'auto minmax(0, 1fr)',
		},
	},
});

export const afterPreview = style({
	borderColor: `color-mix(in oklab, ${vars.color.foreground.accent.rest} 15%, ${vars.color.border.decorative})`,
});

export const fragment = style({
	display: 'grid',
	flex: '1 1 0',
	minInlineSize: 0,
	overflow: 'hidden',
	placeItems: 'center',
	selectors: { '& + &': { borderInlineStart: rule } },
	'@container': { [NARROW]: { gridRow: 2 } },
});

export const crop = style({
	display: 'block',
	maxBlockSize: '100%',
	overflow: 'hidden',
	position: 'relative',
});

export const image = style({
	display: 'block',
	maxInlineSize: 'none',
	position: 'absolute',
});

export const message = style({
	color: vars.color.foreground.secondary,
	display: 'grid',
	fontSize: vars.font.caption.fontSize,
	inlineSize: '100%',
	paddingInline: vars.space['4'],
	placeItems: 'center',
	textAlign: 'center',
	flex: 1,
});

export const mobileLabel = style({
	color: vars.color.foreground.secondary,
	display: 'none',
	fontSize: vars.font.caption.fontSize,
	paddingInline: vars.space['4'],
	'@container': { [NARROW]: { display: 'block', gridColumn: '1 / -1', gridRow: 1 } },
});

export const rowState = style({
	alignItems: 'center',
	color: vars.color.foreground.secondary,
	display: 'flex',
	fontSize: vars.font.caption.fontSize,
	gap: vars.space['4'],
	justifySelf: 'end',
	whiteSpace: 'nowrap',
	'@container': { [NARROW]: { alignSelf: 'start', gridColumn: 2, gridRow: 1 } },
});

export const rowArrow = style({
	selectors: {
		[`${row}:hover &`]: { color: vars.color.foreground.accent.rest },
		[`${row}:focus-visible &`]: { color: vars.color.foreground.accent.rest },
	},
});

export const empty = style({
	border: rule,
	borderRadius: SECTION_RADIUS,
	color: vars.color.foreground.secondary,
	margin: 0,
	padding: vars.space['16'],
});
