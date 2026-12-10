import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

const hashColumnSize = '1em';

export const overlay = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.backdrop,
			inset: 0,
			position: 'fixed',
			zIndex: 100,
		},
	},
});

export const modalPassThrough = style({
	'@layer': {
		components: {
			backgroundColor: 'transparent',
			border: 'none',
			boxShadow: 'none',
			maxInlineSize: 'none',
			outline: 'none',
			overflow: 'visible',
			padding: 0,
		},
	},
});

export const panel = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			display: 'flex',
			flexDirection: 'column',
			inlineSize: `min(38rem, 100% - 2 * ${vars.space['16']})`,
			insetBlockStart: 'min(15dvh, 8rem)',
			insetInline: 0,
			marginInline: 'auto',
			maxBlockSize: 'none',
			overflow: 'visible',
			position: 'fixed',
			zIndex: 101,
		},
	},
});

export const panelFieldShell = style({
	'@layer': {
		components: {
			borderColor: vars.color.border.decorative,
			borderRadius: vars.radius.surface,
			borderStyle: 'solid',
			borderWidth: '1px',
			boxShadow: vars.shadow.floating,
			display: 'flex',
			flexDirection: 'column',
			inlineSize: '100%',
			maxBlockSize: 'min(70dvh, 40rem)',
			minBlockSize: 0,
			overflow: 'hidden',
		},
	},
});

export const panelResultsRegion = style({
	'@layer': {
		components: {
			borderBlockStartColor: vars.color.border.decorative,
			borderBlockStartStyle: 'solid',
			borderBlockStartWidth: '1px',
			display: 'flex',
			flexDirection: 'column',
			maxBlockSize: 'min(calc(70dvh - 3rem), 36rem)',
			minBlockSize: 0,
			overflow: 'hidden',
			paddingBlockEnd: vars.space['8'],
		},
	},
});

export const autocomplete = style({
	'@layer': {
		components: {
			display: 'flex',
			flex: 1,
			flexDirection: 'column',
			minBlockSize: 0,
		},
	},
});

export const dialog = style({
	'@layer': {
		components: {
			display: 'flex',
			flex: 1,
			flexDirection: 'column',
			maxBlockSize: 'inherit',
			minBlockSize: 0,
			outline: 'none',
		},
	},
});

// The Lockup root supplies the flex row. The Esc button is the tallest rail, so it sets the row's
// block size, and the padding adds to it.
export const inputRow = style({
	'@layer': {
		components: {
			flexShrink: 0,
			paddingBlock: vars.space['12'],
			// The start lines the icon up with the page titles below. The end lines the Esc key up with
			// the breadcrumbs, because the Button's own padding sits between its edge and the key.
			paddingInlineEnd: vars.space['8'],
			paddingInlineStart: `calc(${vars.space['8']} + ${vars.space['12']})`,
			'@container': {
				'(inline-size < 16rem)': {
					columnGap: vars.space['8'],
					paddingInline: vars.space['8'],
				},
			},
			'@media': {
				'(hover: none) and (pointer: coarse)': {
					paddingBlock: vars.space['8'],
				},
			},
			selectors: {
				// One focus indicator, drawn on the row's lower edge. Once an item takes virtual focus,
				// its own ring is the indicator, so the row's line steps aside.
				'&:has(input:focus-visible:not([aria-activedescendant]))': {
					boxShadow: `inset 0 -2px 0 0 ${vars.color.focus}`,
				},
			},
		},
	},
});

export const searchIcon = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			flexShrink: 0,
			'@container': {
				'(inline-size < 16rem)': { display: 'none' },
			},
		},
	},
});

export const input = style({
	'@layer': {
		components: {
			appearance: 'none',
			backgroundColor: 'transparent',
			border: 'none',
			color: vars.color.foreground.primary,
			display: 'block',
			fontFamily: 'inherit',
			// 16px also keeps iOS Safari from zooming the page into a focused input.
			fontSize: vars.font.body.fontSize,
			inlineSize: '100%',
			minInlineSize: 0,
			outline: 'none',
			padding: 0,
			selectors: {
				'&::placeholder': {
					color: vars.color.foreground.secondary,
				},
				// Keep the native clear control from crowding the close button.
				'&::-webkit-search-cancel-button': {
					appearance: 'none',
				},
			},
		},
	},
});

export const close = style({
	'@layer': {
		components: {
			'@media': {
				'(hover: none) and (pointer: coarse)': {
					minBlockSize: '2.75rem',
					minInlineSize: '2.75rem',
				},
			},
		},
	},
});

export const closeKey = style({
	'@layer': {
		components: {
			'@media': {
				'(hover: none) and (pointer: coarse)': { display: 'none' },
			},
		},
	},
});

export const closeIcon = style({
	'@layer': {
		components: {
			display: 'none',
			'@media': {
				'(hover: none) and (pointer: coarse)': { display: 'inline-block' },
			},
		},
	},
});

export const results = style({
	'@layer': {
		components: {
			display: 'flex',
			flex: 1,
			flexDirection: 'column',
			gap: vars.space['4'],
			minBlockSize: 0,
			overflowY: 'auto',
			overscrollBehaviorY: 'contain',
			padding: vars.space['8'],
			scrollPaddingBlock: vars.space['8'],
			selectors: {
				'&:empty': {
					padding: 0,
				},
			},
		},
	},
});

// The status line is a live region. With results showing, the list says everything, so only
// assistive technology reads the count.
export const statusHidden = style({
	'@layer': {
		components: {
			blockSize: '1px',
			clipPath: 'inset(50%)',
			inlineSize: '1px',
			margin: '-1px',
			overflow: 'hidden',
			padding: 0,
			position: 'absolute',
			whiteSpace: 'nowrap',
		},
	},
});

// Every row is a size container, so a page row can stack its breadcrumbs under the title once the
// row is too narrow for both.
export const result = style({
	'@layer': {
		components: {
			borderRadius: vars.radius.control,
			color: vars.color.foreground.primary,
			containerName: 'result',
			containerType: 'inline-size',
			display: 'flex',
			fontSize: vars.font.label.fontSize,
			lineHeight: vars.font.label.lineHeight,
			outline: 'none',
			paddingBlock: vars.space['8'],
			paddingInline: vars.space['12'],
			textDecoration: 'none',
			selectors: {
				'&[data-hovered], &[data-focused]': {
					backgroundColor: vars.color.background.neutral.subtle,
				},
				'&[data-focus-visible]': {
					outlineColor: vars.color.focus,
					outlineOffset: '-2px',
					outlineStyle: 'solid',
					outlineWidth: '2px',
				},
			},
			'@media': {
				'(hover: none) and (pointer: coarse)': {
					paddingBlock: vars.space['12'],
				},
			},
		},
	},
});

// A page starts a group, so it takes more space above than a hit does, and its hits sit at the
// rows' own pitch.
export const pageResult = style({
	'@layer': {
		components: {
			marginBlockStart: vars.space['12'],
			selectors: {
				'&:first-child': {
					marginBlockStart: 0,
				},
			},
		},
	},
});

// The `#` sits under the page title's first letter and the text one step in, so the hit's own
// text is set apart from the title without a second left edge.
export const hitResult = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
		},
	},
});

// A page row's lockup holds the title and breadcrumbs. Rails are baseline-aligned with the title,
// not centred, because both are text. A title too long to share a line with its breadcrumbs wraps
// them below it, at the start edge, so the title keeps the row's width.
export const pageLockup = style({
	'@layer': {
		components: {
			alignItems: 'baseline',
			flex: 1,
			flexWrap: 'wrap',
			justifyContent: 'space-between',
			minInlineSize: 0,
			rowGap: vars.space['4'],
			'@container': {
				'result (inline-size < 24rem)': {
					alignItems: 'stretch',
					flexDirection: 'column',
					flexWrap: 'nowrap',
				},
			},
		},
	},
});

export const pageTitle = style({
	'@layer': {
		components: {
			fontWeight: vars.font.weight.emphasis,
			overflowWrap: 'anywhere',
		},
	},
});

export const breadcrumbs = style({
	'@layer': {
		components: {
			alignItems: 'baseline',
			color: vars.color.foreground.secondary,
			columnGap: vars.space['4'],
			flexWrap: 'wrap',
			fontSize: vars.font.caption.fontSize,
			lineHeight: vars.font.caption.lineHeight,
			justifyContent: 'flex-end',
			minInlineSize: 0,
			overflowWrap: 'anywhere',
			'@container': {
				'result (inline-size < 24rem)': {
					justifyContent: 'flex-start',
				},
			},
		},
	},
});

// One crumb, with its chevron as a rail, so the chevron centres on the crumb's first line and the
// text sits on the shared baseline.
export const breadcrumb = style({
	'@layer': {
		components: {
			minInlineSize: 0,
		},
	},
});

export const breadcrumbChevron = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			selectors: {
				// The icon points toward the next crumb, so it flips with the reading direction.
				'&:dir(rtl)': {
					transform: 'scaleX(-1)',
				},
			},
		},
	},
});

export const hitLockup = style({
	'@layer': {
		components: {
			alignItems: 'baseline',
			flex: 1,
			minInlineSize: 0,
		},
	},
});

// A fixed width, so every `#` and every body hit's blank gutter give the text the same left edge.
export const headingHash = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			fontWeight: vars.font.weight.emphasis,
			inlineSize: hashColumnSize,
			justifyContent: 'flex-start',
		},
	},
});

export const hitTitle = style({
	'@layer': {
		components: {
			overflowWrap: 'anywhere',
		},
	},
});

export const hitText = style({
	'@layer': {
		components: {
			display: 'flex',
			flex: 1,
			flexDirection: 'column',
			gap: vars.space['4'],
			minInlineSize: 0,
			// Past the hash column and its gap, so a snippet lines up with a heading hit's text.
			paddingInlineStart: `calc(${hashColumnSize} + ${vars.space['8']})`,
		},
	},
});

export const hitSection = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			fontWeight: vars.font.weight.label,
			overflowWrap: 'anywhere',
		},
	},
});

export const snippet = style({
	'@layer': {
		components: {
			WebkitBoxOrient: 'vertical',
			WebkitLineClamp: 2,
			display: '-webkit-box',
			overflow: 'hidden',
			overflowWrap: 'anywhere',
		},
	},
});

// A match is one mark on the text itself: the emphasis weight and an accent underline. A tinted
// box around a single letter read as a rendering artefact, and a page title is already bold, so
// weight alone would not show its match.
export const highlight = style({
	'@layer': {
		components: {
			backgroundColor: 'transparent',
			color: vars.color.foreground.primary,
			fontWeight: vars.font.weight.emphasis,
			textDecorationColor: vars.color.border.accent.strong,
			textDecorationLine: 'underline',
			textDecorationThickness: '2px',
			textUnderlineOffset: '0.2em',
		},
	},
});

export const empty = style({
	'@layer': {
		components: {
			paddingBlock: vars.space['24'],
			paddingInline: vars.space['16'],
			textAlign: 'center',
		},
	},
});

export const pill = style({
	'@layer': {
		components: {
			alignItems: 'center',
			backgroundColor: vars.color.background.surface.subdued,
			border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			borderRadius: vars.radius.control,
			color: vars.color.foreground.secondary,
			columnGap: vars.space['8'],
			cursor: 'default',
			display: 'inline-flex',
			fontSize: vars.font.label.fontSize,
			inlineSize: '15rem',
			lineHeight: vars.font.label.lineHeight,
			minBlockSize: vars.controlSize['32'],
			paddingInline: vars.space['12'],
			selectors: {
				'&[data-hovered]': {
					borderColor: vars.color.border.control.hover,
					color: vars.color.foreground.primary,
				},
			},
		},
	},
});

export const pillLabel = style({
	'@layer': {
		components: {
			flex: 1,
			textAlign: 'start',
		},
	},
});

export const pillKeys = style({
	'@layer': {
		components: {
			flexShrink: 0,
		},
	},
});
