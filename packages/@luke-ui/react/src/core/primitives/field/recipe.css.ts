import { createVar, fallbackVar } from '@vanilla-extract/css';
import { iconMaskUrls } from '../../../../.generated/icon-mask-data.js';
import { vars } from '../../../theme/contract.css.js';
import { ICON_SIZES } from '../../icon/icon-sizing.js';
import { iconMaskStyle } from '../../icon/mask-style.js';
import { style } from '../../styles/layered-style.css.js';
import { pressFeedback, unselectableLabel } from '../../styles/press-feedback.js';
import { recipe } from '../../styles/recipe.js';
import type { SlottedConfigInput } from '../../styles/recipe.js';
import { contextualDisabledForeground, contextualForeground } from '../../styles/surface.js';

const dataDisabledSelector = '[data-disabled="true"]';

/**
 * Optional indentation for error messages that sit beneath a control+label row.
 * Descriptions stay at the field's inline start; only the error tone reads this
 * var. The `inline` slot sets it from `inlineFieldIndent` so an `InlineField` hangs
 * its error under the label text.
 */
const fieldMessageIndent = createVar();

/**
 * Inline distance from the start edge of an inline control to its label text: the control's
 * width plus the gap before the label. An inline control root (`CheckboxRoot`, `SwitchRoot`) sets it
 * per size, and the `inline` slot reads it, so any inline control indents its error the same way.
 */
export const inlineFieldIndent = createVar();

/** Gap between an inline control and its label text. */
export const inlineControlGap = vars.space['8'];

/**
 * Field text comes from data and translations: a long compound word, or an email address quoted in
 * an error, can be wider than the field. Break it, as `Text` does, rather than overflow the field.
 */
const fieldTextOverflowWrap = 'break-word';

/** Gap between the error icon and the message text that follows it. */
const errorIconGap = vars.space['8'];

/**
 * Inline size of the error icon's rail. It is `fieldMessageIndent` less the gap, so the rail plus
 * the gap spans the indent exactly and the message text starts at the label's inline edge. `max()`
 * floors the rail at the icon's own size when no indent is set.
 */
const errorIconRailInlineSize = `max(calc(${fallbackVar(fieldMessageIndent, '0px')} - ${errorIconGap}), ${ICON_SIZES.xsmall})`;

/**
 * Raw slotted config for the `Field` primitive.
 *
 * A field's text sits on whatever surface surrounds the field, so every colour reads that
 * surface's foreground context: readable on a solid fill as well as a standard surface.
 *
 * Slots: `root` (stacked layout), `inline` (inline-control layout), `label`, `inlineLabel` (the
 * clickable label of an inline control such as `CheckboxLabel`), `inlineLabelText` (the text of a
 * composed inline control's label), `necessityMarker` (the required marker after a label's text),
 * `groupLabel` (the label of a group of choices, at body size and emphasis weight), `message`
 * (description/error text), and `icon` (the error message's leading icon).
 *
 * `FieldError` lays the error `message` out with `lockupRecipe`, which centres the `icon` rail on
 * the message's first line and keeps wrapped lines aligned with the text. This recipe supplies the
 * rail's size and glyph.
 */
const fieldConfig = {
	slots: {
		root: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['4'],
			minInlineSize: 0,
		},
		inline: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['4'],
			minInlineSize: 0,
			// The error hangs under the label text by the control root's `inlineFieldIndent`;
			// descriptions stay at the field's inline edge.
			vars: {
				[fieldMessageIndent]: fallbackVar(inlineFieldIndent, '0px'),
			},
		},
		label: {
			color: contextualForeground('primary'),
			...vars.font.label,
			minInlineSize: 0,
			overflowWrap: fieldTextOverflowWrap,

			selectors: {
				[`${dataDisabledSelector} &`]: {
					color: contextualDisabledForeground(),
				},
			},
		},
		// Keep this after `label` so the properties it repeats win.
		groupLabel: {
			...vars.font.body,
			fontWeight: vars.font.weight.emphasis,
		},
		inlineLabel: {
			alignItems: 'flex-start',
			color: 'inherit',
			display: 'inline-flex',
			font: 'inherit',
			gap: inlineControlGap,
			minInlineSize: 0,
			// Bare label text is an anonymous flex item, whose minimum is its longest word.
			// `anywhere`, unlike `break-word`, also lowers that minimum, so the word can wrap.
			overflowWrap: 'anywhere',
			...pressFeedback,
			...unselectableLabel,
			selectors: {
				[`&${dataDisabledSelector}`]: {
					color: contextualDisabledForeground(),
					cursor: 'not-allowed',
				},
			},
		},
		// A flex item's automatic minimum is its longest word, so the text needs a zero minimum to
		// wrap a word wider than the field.
		inlineLabelText: {
			minInlineSize: 0,
		},
		necessityMarker: {},
		message: {
			...vars.font.label,
			fontWeight: vars.font.weight.body,
			minInlineSize: 0,
			overflowWrap: fieldTextOverflowWrap,
		},
		icon: {},
	},
	defaultVariants: {
		necessityIndicator: 'required-asterisk',
		tone: 'description',
	},
	variants: {
		necessityIndicator: {
			'required-asterisk': {},
			'required-label': {
				necessityMarker: {
					color: contextualForeground('secondary'),
					fontWeight: vars.font.weight.body,
					selectors: {
						[`${dataDisabledSelector} &`]: {
							color: 'inherit',
						},
					},
				},
			},
			'optional-label': {
				necessityMarker: {
					color: contextualForeground('secondary'),
					fontWeight: vars.font.weight.body,
					selectors: {
						[`${dataDisabledSelector} &`]: {
							color: 'inherit',
						},
					},
				},
			},
		},
		tone: {
			description: {
				message: {
					color: contextualForeground('secondary'),
				},
			},
			error: {
				icon: {
					// The icon follows the message colour, which collapses to on-solid colour on a solid
					// fill. The icon's shape and the message text carry the error, never the hue alone.
					...iconMaskStyle(iconMaskUrls.exclamationTriangle),
					// The rail has no content to size it, and the mask paints only inside its box.
					blockSize: ICON_SIZES.xsmall,
					inlineSize: errorIconRailInlineSize,
					maskSize: ICON_SIZES.xsmall,
				},
				message: {
					color: contextualForeground('danger'),
					gap: errorIconGap,
				},
			},
		},
	},
} as const satisfies SlottedConfigInput;

/**
 * Slotted recipe for the `Field` primitive.
 *
 * `fieldRecipe({ necessityIndicator, tone }).root() / .inline() / .label() / .inlineLabel() /
 * .inlineLabelText() / .necessityMarker() / .message() / .icon()`.
 */
export const fieldRecipe = recipe(fieldConfig);

/**
 * An error that arrives while a pointer is pressed. It stays in the document, so the control still
 * names it as its description, but takes no space and draws nothing until the press ends.
 */
export const hiddenFieldErrorStyle = style({
	blockSize: 0,
	overflow: 'hidden',
	position: 'absolute',
	visibility: 'hidden',
});

/** The block size an error had when the current press began. */
export const heldBlockSizeVar = createVar();

/**
 * An error held at the block size it had when the press began, or the empty space of one that
 * cleared. A longer new message clips to the space instead of drawing over what follows.
 */
export const heldFieldErrorSpaceStyle = style({
	blockSize: heldBlockSizeVar,
	boxSizing: 'border-box',
	overflow: 'clip',
});
