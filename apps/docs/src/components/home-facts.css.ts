import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';

export const clip = style({
	'@layer': {
		components: {
			overflow: 'clip',
		},
	},
});

export const exampleCode = style({
	'@layer': {
		components: {
			borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
		},
	},
});

// At 320px with 200% text, a long word in a heading can be wider than the column. Hyphenate where
// the browser can, rather than breaking the word with no hyphen.
export const heading = style({
	'@layer': {
		components: {
			hyphens: 'auto',
		},
	},
});

// Twoslash marks the code the compiler rejects and puts its message on the next line.
export const typeError = style({});

globalStyle(`${typeError} .twoslash-error`, {
	'@layer': {
		components: {
			textDecorationColor: vars.color.foreground.danger.rest,
			textDecorationLine: 'underline',
			textDecorationSkipInk: 'none',
			textDecorationStyle: 'wavy',
			textDecorationThickness: vars.borderWidth.thin,
			textUnderlineOffset: '0.2em',
		},
	},
});

globalStyle(`${typeError} .twoslash-error-line`, {
	'@layer': {
		components: {
			border: `${vars.borderWidth.thin} solid ${vars.color.border.danger.strong}`,
			borderRadius: vars.radius.detail,
			color: vars.color.foreground.danger.rest,
			fontFamily: vars.font.family.body,
			fontSize: vars.font.label.fontSize,
			lineHeight: vars.font.label.lineHeight,
			marginBlock: vars.space['8'],
			paddingBlock: vars.space['8'],
			paddingInline: vars.space['12'],
			whiteSpace: 'normal',
			'@media': {
				'(forced-colors: active)': {
					borderColor: 'CanvasText',
					color: 'CanvasText',
				},
			},
		},
	},
});
