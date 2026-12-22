import { breakpoints, vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '../styles/layered-style.js';

export const clip = style({
	overflow: 'clip',
});

export const exampleCode = style({
	borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
});

// At 320px with 200% text, a long word in a heading can be wider than the column. Hyphenate where
// the browser can, rather than breaking the word with no hyphen.
export const heading = style({
	hyphens: 'auto',
	'@container': {
		[`(inline-size < ${breakpoints.bp640}px)`]: {
			fontSize: vars.font.heading3.fontSize,
			letterSpacing: vars.font.heading3.letterSpacing,
			// Preserve heading2's trim proportions at the smaller size.
			lineHeight: 40 / 32,
		},
	},
});

// Hairlines between the accessibility rows, not around them.
export const area = style({
	paddingBlock: vars.space['16'],
	selectors: {
		'&:first-child': { paddingBlockStart: 0 },
		'&:last-child': { paddingBlockEnd: 0 },
		'& + &': {
			borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
		},
	},
});

export const areaIcon = style({
	color: vars.color.foreground.secondary,
});

// A long token such as `prefers-reduced-motion` breaks rather than widening the row at 200% text.
export const areaDetail = style({
	display: 'flex',
	maxInlineSize: '100%',
	minInlineSize: 0,
	overflowWrap: 'anywhere',
});

export const typeError = style({
	containerType: 'inline-size',
});

// Both versions size the same grid cell so wrapping the diagnostic never moves the button.
globalStyle(`${typeError} figure`, {
	counterReset: 'line',
	gridArea: '1 / 1',
	minInlineSize: 0,
	// The version that appears shows at once and fades in. The other fades out, then leaves the
	// tab order and the accessibility tree.
	transition: `opacity ${vars.motion.enter.duration} ${vars.motion.enter.easing}, visibility 0s`,
});

globalStyle(`${typeError} figure[inert]`, {
	opacity: 0,
	transition: `opacity ${vars.motion.enter.duration} ${vars.motion.enter.easing}, visibility 0s linear ${vars.motion.enter.duration}`,
	visibility: 'hidden',
});

globalStyle(`${typeError} figcaption`, {
	backgroundColor: vars.color.background.surface.base,
	borderInlineEnd: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	color: vars.color.foreground.primary,
	flexGrow: 0,
	fontFamily: vars.font.family.code,
	marginBlock: `calc(-1 * ${vars.space['4']} - ${vars.borderWidth.thin})`,
	marginInlineStart: `calc(-1 * ${vars.space['16']})`,
	paddingBlock: vars.space['12'],
	paddingInline: vars.space['16'],
});

globalStyle(`${typeError} code .line`, {
	counterIncrement: 'line',
	paddingBlock: '0.15em',
});

globalStyle(`${typeError} code .line::before`, {
	color: vars.color.foreground.secondary,
	content: 'counter(line) / ""',
	display: 'inline-block',
	inlineSize: '2ch',
	marginInlineEnd: vars.space['16'],
	textAlign: 'end',
	userSelect: 'none',
});

globalStyle(`${typeError} .line:has(.twoslash-error)`, {
	backgroundColor: vars.color.background.danger.subtle,
});

globalStyle(`${typeError} .twoslash-error`, {
	textDecorationColor: vars.color.foreground.danger.rest,
	textDecorationLine: 'underline',
	textDecorationSkipInk: 'none',
	textDecorationStyle: 'wavy',
	textDecorationThickness: vars.borderWidth.thin,
	textUnderlineOffset: '0.2em',
});

globalStyle(`${typeError} .twoslash-error-line`, {
	// Keep the diagnostic readable as the source scrolls horizontally.
	backgroundColor: vars.color.background.surface.subdued,
	border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	borderRadius: vars.radius.detail,
	color: vars.color.foreground.danger.rest,
	fontFamily: vars.font.family.body,
	fontSize: vars.font.label.fontSize,
	lineHeight: vars.font.label.lineHeight,
	insetInlineStart: 0,
	marginBlock: vars.space['8'],
	maxInlineSize: `calc(100cqi - ${vars.space['32']} - 2 * ${vars.borderWidth.thin})`,
	overflowWrap: 'anywhere',
	position: 'sticky',
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['12'],
	whiteSpace: 'normal',
	'@media': {
		'(forced-colors: active)': {
			borderColor: 'CanvasText',
			color: 'CanvasText',
		},
	},
});
