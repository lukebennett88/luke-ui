import { breakpoints, vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { appVars } from '../styles/app-tokens.css.js';
import { SECTION_RADIUS } from '../styles/style-rules.js';

const NARROW = `(inline-size < ${breakpoints.bp640}px)`;
const rule = `${vars.borderWidth.thin} solid color-mix(in oklab, ${vars.color.border.decorative} 55%, ${vars.color.background.surface.raised})`;

export const sheet = style({
	border: rule,
	borderRadius: SECTION_RADIUS,
});

/** Box has no per-corner radius, so the column headings round the sheet's top corners. */
export const columns = style({
	borderStartEndRadius: SECTION_RADIUS,
	borderStartStartRadius: SECTION_RADIUS,
});

export const groupHeading = style({ borderBlockStart: rule });

export const row = style({
	borderBlockStart: rule,
	color: vars.color.foreground.primary,
	textDecoration: 'none',
	selectors: {
		'&:focus-visible': { outlineOffset: '-2px', position: 'relative', zIndex: 1 },
		'&:active': { background: vars.color.background.accent.subtle },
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
	overflowWrap: 'anywhere',
	'@container': { [NARROW]: { gridColumn: 1, gridRow: 1 } },
});

export const captureDetail = style({ minBlockSize: '1lh' });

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
	alignSelf: 'center',
	flex: 1,
	paddingInline: vars.space['4'],
});

export const mobileLabel = style({
	display: 'none',
	paddingInline: vars.space['4'],
	'@container': { [NARROW]: { display: 'block', gridColumn: '1 / -1', gridRow: 1 } },
});

export const rowState = style({
	whiteSpace: 'nowrap',
	'@container': { [NARROW]: { alignSelf: 'start', gridColumn: 2, gridRow: 1 } },
});

export const rowArrow = style({
	selectors: {
		[`${row}:hover &`]: { color: vars.color.foreground.accent.rest },
		[`${row}:focus-visible &`]: { color: vars.color.foreground.accent.rest },
	},
});
