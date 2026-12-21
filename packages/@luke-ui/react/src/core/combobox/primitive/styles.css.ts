import { createVar } from '@vanilla-extract/css';
import type { StyleRule } from '@vanilla-extract/css';
import { iconMaskUrls } from '../../../../.generated/icon-mask-data.js';
import { vars } from '../../../theme/contract.css.js';
import { FONT_METRIC_SCALE } from '../../../theme/font-metric-scale.js';
import { MOTION_DURATION_SCALE } from '../../../theme/motion.js';
import { iconSizeVars } from '../../icon/icon-sizing.js';
import { iconMaskStyle } from '../../icon/mask-style.js';
import { iconSizeVariants } from '../../icon/recipe.css.js';
import { iconMask } from '../../icon/styles.css.js';
import { standardButtonSurface } from '../../primitives/button/recipe.css.js';
import {
	autofilledDisabledInputSelector,
	autofilledDisabledInputStyle,
	autofilledInputSelector,
	autofilledInputStyle,
	filledInputSelectors,
	filledInputStyle,
	touchInputTypography,
} from '../../primitives/text-input/styles.css.js';
import { FIELD_CONTROL_ICON_SIZE, MIN_TARGET_SIZE } from '../../sizing/control-size.js';
import { classSelector } from '../../styles/class-selector.js';
import { fieldChrome } from '../../styles/field-chrome.js';
import {
	composeInputStateSelectors,
	descendantDisabledSelector,
} from '../../styles/input-states.js';
import { INTERACTION_STATE_LAYER_PROPERTY } from '../../styles/interaction-state-layer.js';
import { globalStyleInLayer, style } from '../../styles/layered-style.css.js';
import { overlayMotion } from '../../styles/overlay-motion.js';
import { pressFeedback, unselectableLabel } from '../../styles/press-feedback.js';
import { recipe } from '../../styles/recipe.js';
import type { SlottedConfigInput } from '../../styles/recipe.js';
import { interactionStateLayer } from '../../styles/state-layer.css.js';
import { adaptiveStateLayer } from '../../styles/state-layer.js';
import { surfaceStyle } from '../../styles/surface.js';
import { COMBOBOX_ACTION_SIZE, COMBOBOX_CHECK_ICON_SIZE } from '../combobox-sizing.js';

// The popover starts this far from its resting place, on the side facing the trigger. React Aria
// publishes the resolved placement, so a flipped popover slides in from the flipped side.
const POPOVER_SLIDE_DISTANCE = '4px';
const popoverSlideVar = createVar();
const raisedSurface = surfaceStyle('surface.raised');

/** Set by Select/Combobox popovers to the usable overlay inline size. */
export const popoverAvailableInlineSizeVar = createVar();

// React Aria publishes disabled and invalid state on the group, so those states
// do not need to probe descendants.
const { disabled, focusWithin, hover, invalid, readOnly } = composeInputStateSelectors();

// The well ring tracks the text input so inner actions do not paint a second ring.
const inputFocus = `${focusWithin}:has(input:focus)`;

const chrome = fieldChrome({
	disabled,
	focus: inputFocus,
	hover,
	invalid,
	readOnly,
});

const actionTransitions = {
	transitionDuration: vars.motion.feedback.duration,
	transitionProperty: `background-color, background-image, color, ${INTERACTION_STATE_LAYER_PROPERTY}`,
	transitionTimingFunction: vars.motion.feedback.easing,
} as const;

const stateLayerGradient = `linear-gradient(${interactionStateLayer}, ${interactionStateLayer})`;

// The toggle sits inside the control's border, so its outer corners follow the control's inner
// radius. The inner corners stay square against the divider.
const toggleRadius = `calc(${vars.radius.control} - ${vars.borderWidth.thin})`;

// An invalid control paints the divider in the danger colour, so the cue covers the whole control.
// Sibling and child combinators keep the match on this control, because `:has()` on an ancestor
// would match every control in a form that holds one invalid input.
const invalidControl = '[data-invalid="true"] > &, input[aria-invalid="true"] ~ &';

/**
 * The listbox toggle: a button segment attached to the trailing end of the control. It takes the
 * standard Button's fill, finish, and state layers, and a full-height divider separates it from the
 * input. It paints no drop shadow, because the control's border frames it and a shadow would spill
 * over that border. The finish and the pressed inset carry the raised cue.
 */
const comboboxToggleStyles = {
	...standardButtonSurface,
	'@media': {
		'(forced-colors: active)': {
			backgroundColor: 'ButtonFace',
			backgroundImage: 'none',
			borderInlineStartColor: 'ButtonText',
			boxShadow: 'none',
			color: 'ButtonText',
			forcedColorAdjust: 'auto',
			selectors: {
				'&[data-disabled="true"]': { color: 'GrayText', opacity: 1 },
				'&[data-hovered="true"]:not([data-disabled="true"]):not([aria-disabled="true"])': {
					backgroundColor: 'Highlight',
					color: 'HighlightText',
					outlineColor: 'Highlight',
				},
				'&[data-pressed="true"]:not([data-disabled="true"]):not([aria-disabled="true"])': {
					backgroundColor: 'Highlight',
					color: 'HighlightText',
					outlineColor: 'Highlight',
				},
			},
		},
	},
	alignItems: 'center',
	alignSelf: 'stretch',
	appearance: 'none',
	border: 'none',
	borderInlineStart: `${vars.borderWidth.thin} solid ${vars.color.border.control.rest}`,
	borderRadius: 0,
	borderEndEndRadius: toggleRadius,
	borderStartEndRadius: toggleRadius,
	boxShadow: 'none',
	display: 'inline-flex',
	flexShrink: 0,
	fontFamily: 'inherit',
	fontSize: 'inherit',
	fontWeight: 'inherit',
	justifyContent: 'center',
	minInlineSize: MIN_TARGET_SIZE,
	paddingBlock: 0,
	paddingInline: 0,
	...pressFeedback,
	transform: 'none',
	...actionTransitions,

	selectors: {
		...standardButtonSurface.selectors,
		'&[data-disabled="true"]': { cursor: 'not-allowed' },
		'&[data-pressed="true"]:not([data-disabled="true"])': { boxShadow: vars.shadow.inset },
		[descendantDisabledSelector]: { color: vars.color.foreground.disabled },
		[invalidControl]: { borderInlineStartColor: vars.color.border.danger.strong },
	},
} satisfies StyleRule;

/**
 * The clear button: a quiet inline icon button inside the input. It draws no fill or border at rest,
 * and its cross keeps the secondary foreground, which clears 4.5:1 on every surface. Hover and press
 * paint the adaptive state layer behind the icon. Its hit area is the whole button, never below 24px.
 */
const comboboxClearStyles = {
	'@media': {
		'(forced-colors: active)': {
			backgroundColor: 'ButtonFace',
			boxShadow: 'none',
			color: 'ButtonText',
			forcedColorAdjust: 'auto',
			selectors: {
				'&[data-disabled="true"]': { color: 'GrayText', opacity: 1 },
				'&[data-hovered="true"]:not([data-disabled="true"]):not([aria-disabled="true"])': {
					backgroundColor: 'Highlight',
					boxShadow: 'none',
					color: 'HighlightText',
					outlineColor: 'Highlight',
					transform: 'none',
				},
				'&[data-pressed="true"]:not([data-disabled="true"]):not([aria-disabled="true"])': {
					backgroundColor: 'Highlight',
					boxShadow: 'none',
					color: 'HighlightText',
					outlineColor: 'Highlight',
					transform: 'none',
				},
			},
		},
	},
	alignItems: 'center',
	appearance: 'none',
	backgroundColor: 'transparent',
	backgroundImage: stateLayerGradient,
	border: 'none',
	borderRadius: vars.radius.detail,
	boxShadow: 'none',
	color: vars.color.foreground.secondary,
	display: 'inline-flex',
	flexShrink: 0,
	fontFamily: 'inherit',
	fontSize: 'inherit',
	fontWeight: 'inherit',
	justifyContent: 'center',
	marginInlineEnd: vars.space['4'],
	minBlockSize: MIN_TARGET_SIZE,
	minInlineSize: MIN_TARGET_SIZE,
	paddingBlock: 0,
	...pressFeedback,
	...unselectableLabel,
	transform: 'none',
	...actionTransitions,

	vars: { [interactionStateLayer]: 'transparent' },
	selectors: {
		'&[data-disabled="true"]': { cursor: 'not-allowed' },
		'&[data-hovered="true"]:not([data-disabled="true"])': adaptiveStateLayer('hover'),
		'&[data-pressed="true"]:not([data-disabled="true"])': adaptiveStateLayer('pressed'),
		[descendantDisabledSelector]: { color: vars.color.foreground.disabled },
	},
} satisfies StyleRule;

// The medium clear button is 28px square around a 20px icon. The toggle is as wide as the control
// is tall, and as tall as the control's inner box.
const comboboxClearSizes = {
	medium: { blockSize: COMBOBOX_ACTION_SIZE, inlineSize: COMBOBOX_ACTION_SIZE },
	small: { blockSize: MIN_TARGET_SIZE, inlineSize: MIN_TARGET_SIZE },
} satisfies Record<string, StyleRule>;

const comboboxToggleSizes = {
	medium: { inlineSize: vars.controlSize['40'] },
	small: { inlineSize: vars.controlSize['32'] },
} satisfies Record<string, StyleRule>;

/** Marker class on every combobox and select item, for rules that reach into its content. */
export const comboboxItemClassName = style({}, 'combobox-item');

// The active item's `forced-color-adjust: none` inherits, so its content would keep author colours on
// the `Highlight` fill: a `Text` keeps its theme colour and a `Kbd` its surface. Do for that content
// what forced colours would have done. `!important` beats application and utility CSS, which ranks
// below every Luke UI layer under `!important`. An `Icon` paints with its background, so it is left out.
globalStyleInLayer(
	'recipes',
	`${classSelector(comboboxItemClassName)}[data-focused="true"]:not([data-disabled="true"]) *:not(${classSelector(iconMask)})`,
	{
		'@media': {
			'(forced-colors: active)': {
				backgroundColor: 'transparent !important',
				borderColor: 'currentColor !important',
				color: 'inherit !important',
			},
		},
	},
);

/**
 * Raw slotted config for the combobox anatomy.
 *
 * Slots follow the anatomy top to bottom: `root`, `control`, `textInput`,
 * `trigger`, `clearButton`, `popover`, `listBox`, `loadMoreItem`,
 * `section`, `sectionHeading`, `emptyState`, `item`, then the tray-only parts.
 *
 * `control` and `listBox` use a `presentation` variant for tray styles. `trayTrigger` and
 * `trayValue` are tray-only slots. `trigger` is the attached toggle segment and `clearButton` the
 * inline clear button.
 */
const comboboxConfig = {
	slots: {
		root: {
			display: 'flex',
			flexDirection: 'column',
			inlineSize: '100%',
			minInlineSize: 0,
		},
		control: {
			...chrome,
			alignItems: 'center',
			cursor: 'text',
			display: 'inline-flex',
			fontFamily: vars.font.family.body,
			inlineSize: '100%',
			isolation: 'isolate',
			letterSpacing: FONT_METRIC_SCALE[16].letterSpacing,
			lineHeight: FONT_METRIC_SCALE[16].lineHeight,
			minInlineSize: 0,
			overflow: 'visible',
		},
		textInput: {
			appearance: 'none',
			backgroundColor: 'transparent',
			border: 'none',
			color: vars.color.foreground.primary,
			cursor: 'text',
			flex: 1,
			fontFamily: 'inherit',
			fontSize: 'inherit',
			fontWeight: 'inherit',
			inlineSize: '100%',
			letterSpacing: 'inherit',
			lineHeight: 'inherit',
			minInlineSize: 0,
			outline: 'none',
			paddingBlock: 0,

			selectors: {
				'&::placeholder': { color: vars.color.foreground.placeholder, opacity: 1 },
				// Same contract as a text input: an external fill must not paint over the control.
				[`&:where(${filledInputSelectors})`]: filledInputStyle,
				[`&${autofilledInputSelector}`]: autofilledInputStyle,
				[`&${autofilledDisabledInputSelector}`]: autofilledDisabledInputStyle,
				'&:where([data-disabled="true"], :disabled)': {
					color: vars.color.foreground.disabled,
					cursor: 'not-allowed',
				},
			},
		},
		trigger: comboboxToggleStyles,
		clearButton: comboboxClearStyles,
		// The popover is an overlay, so it takes the shared overlay motion roles. See
		// `styles/overlay-motion.ts` for the roles and the reduced-motion rule that follows from them.
		// A 4px slide is too short to carry the shared 250ms entry, so the popover enters in 150ms and
		// leaves in 100ms. Both ease out, so the exit starts moving at once.
		popover: overlayMotion({
			hidden: { opacity: 0, translate: popoverSlideVar },
			properties: ['opacity', 'translate'],
			timing: {
				enter: { duration: MOTION_DURATION_SCALE[300], easing: vars.motion.enter.easing },
				exit: { duration: MOTION_DURATION_SCALE[200], easing: vars.motion.enter.easing },
			},
			rule: {
				'@media': {
					'(forced-colors: active)': {
						backgroundColor: 'Canvas',
						borderColor: 'CanvasText',
						boxShadow: 'none',
						forcedColorAdjust: 'auto',
					},
				},
				...raisedSurface,
				borderColor: vars.color.border.decorative,
				borderRadius: vars.radius.surface,
				borderStyle: 'solid',
				borderWidth: vars.borderWidth.thin,
				boxShadow: vars.shadow.floating,
				display: 'flex',
				flexDirection: 'column',
				inlineSize: 'var(--trigger-width)',
				isolation: 'isolate',
				maxInlineSize: popoverAvailableInlineSizeVar,
				// CSS min wins over max when they conflict, so the floor needs the same cap.
				minInlineSize: `min(var(--trigger-width), ${popoverAvailableInlineSizeVar})`,
				overflow: 'hidden',
				// Merged, not replaced, so the raised surface keeps its foreground resets.
				vars: { ...raisedSurface.vars, [popoverSlideVar]: `0 -${POPOVER_SLIDE_DISTANCE}` },

				selectors: {
					'&[data-placement="top"]': {
						vars: { [popoverSlideVar]: `0 ${POPOVER_SLIDE_DISTANCE}` },
					},
					'&[data-placement="left"]': {
						vars: { [popoverSlideVar]: `${POPOVER_SLIDE_DISTANCE} 0` },
					},
					'&[data-placement="right"]': {
						vars: { [popoverSlideVar]: `-${POPOVER_SLIDE_DISTANCE} 0` },
					},
				},

				'@supports': {
					'(min-block-size: calc-size(fit-content, size))': {
						minBlockSize: 'calc-size(fit-content, min(size, 12em))',
					},
				},
			},
		}),
		listBox: {
			flex: 1,
			inlineSize: '100%',
			listStyle: 'none',
			margin: 0,
			maxBlockSize: '18.75rem',
			minBlockSize: 0,
			outline: 'none',
			overflow: 'auto',
			padding: vars.space['4'],
		},
		loadMoreItem: {
			alignItems: 'center',
			color: vars.color.foreground.secondary,
			display: 'flex',
			inlineSize: '100%',
			justifyContent: 'center',
			minInlineSize: 0,
		},
		section: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['4'],
			paddingBlock: vars.space['8'],
		},
		sectionHeading: {
			color: vars.color.foreground.secondary,
			...vars.font.label,
			paddingBlockEnd: vars.space['4'],
			paddingBlockStart: 0,
			paddingInline: vars.space['12'],
		},
		emptyState: {
			alignItems: 'center',
			color: vars.color.foreground.secondary,
			display: 'flex',
			...vars.font.label,
			justifyContent: 'center',
			paddingBlock: vars.space['24'],
			paddingInline: vars.space['12'],
			textAlign: 'center',
		},
		item: {
			'@media': {
				'(forced-colors: active)': {
					forcedColorAdjust: 'auto',
					selectors: {
						'&[data-disabled="true"]': { color: 'GrayText', opacity: 1 },
						// A forced-colours backplate would paint `Canvas` behind the label and hide the
						// `HighlightText` on it, so the active item opts out and sets both colours. The list
						// repeats every active-state selector below so author colours never show through.
						// The opt-out inherits, so the `comboboxItemClassName` rule resets the item's content.
						[[
							'&[data-focused="true"]:not([data-disabled="true"])',
							'&[data-focused="true"][data-pressed="true"]:not([data-disabled="true"])',
						].join(', ')]: {
							backgroundColor: 'Highlight',
							backgroundImage: 'none',
							color: 'HighlightText',
							forcedColorAdjust: 'none',
							outline: '2px solid HighlightText',
							outlineOffset: '-2px',
						},
					},
				},
			},
			alignItems: 'center',
			backgroundColor: 'transparent',
			backgroundImage: `linear-gradient(${interactionStateLayer}, ${interactionStateLayer})`,
			borderRadius: vars.radius.control,
			color: vars.color.foreground.primary,
			cursor: 'default',
			display: 'flex',
			fontFamily: vars.font.family.body,
			fontWeight: vars.font.weight.body,
			gap: vars.space['8'],
			inlineSize: '100%',
			minBlockSize: MIN_TARGET_SIZE,
			minInlineSize: 0,
			outline: 'none',
			...pressFeedback,
			...unselectableLabel,
			transform: 'none',
			transitionDuration: vars.motion.feedback.duration,
			transitionProperty: `background-color, background-image, color, opacity, outline-color, ${INTERACTION_STATE_LAYER_PROPERTY}`,
			transitionTimingFunction: vars.motion.feedback.easing,

			// React Aria moves the one active item (`data-focused`) with the pointer and the keyboard.
			// The neutral state layer marks it, and `data-focus-visible` adds the ring for keyboard use.
			// Selection shows only the check. Select renders this item too.
			vars: { [interactionStateLayer]: 'transparent' },
			selectors: {
				'&[data-disabled="true"]': {
					color: vars.color.foreground.disabled,
					cursor: 'not-allowed',
					opacity: vars.interaction.disabledOpacity,
				},
				// The selected item's check. CSS owns it, so the item renders no element or state for it.
				'&[data-selected="true"]::after': {
					...iconMaskStyle(iconMaskUrls.check),
					...iconSizeVariants[COMBOBOX_CHECK_ICON_SIZE],
					content: '""',
					flexShrink: 0,
					marginInlineStart: 'auto',
				},
				'&[data-focused="true"]:not([data-disabled="true"])': adaptiveStateLayer('hover'),
				'&[data-focused="true"][data-pressed="true"]:not([data-disabled="true"])':
					adaptiveStateLayer('pressed'),
				'&[data-focus-visible="true"]:not([data-disabled="true"])': {
					outline: `2px solid ${vars.color.focus}`,
					outlineOffset: '-2px',
				},
			},
		},
		trayTrigger: {
			alignItems: 'center',
			appearance: 'none',
			backgroundColor: 'transparent',
			blockSize: '100%',
			border: 'none',
			color: vars.color.foreground.primary,
			display: 'flex',
			inlineSize: '100%',
			justifyContent: 'space-between',
			marginInline: 0,
			// `inlineSize: '100%'` resolves against a shrink-to-fit ancestor, which would collapse
			// the closed trigger onto its selected value. This floor reserves 20ch of value text
			// plus room for the trailing chevron.
			minInlineSize: `calc(20ch + ${COMBOBOX_ACTION_SIZE})`,
			paddingBlock: 0,
			...pressFeedback,
			...unselectableLabel,

			selectors: {
				'&[data-disabled="true"]': { cursor: 'not-allowed' },
			},
		},
		trayValue: {
			flex: 1,
			minInlineSize: 0,
			overflow: 'hidden',
			textAlign: 'start',
			textOverflow: 'ellipsis',
			whiteSpace: 'nowrap',

			selectors: {
				'&[data-placeholder="true"]': { color: vars.color.foreground.placeholder },
			},
		},
	},
	defaultVariants: { presentation: 'popover', size: 'medium' },
	variants: {
		presentation: {
			popover: {},
			tray: {
				control: {
					flexShrink: 0,
					inlineSize: 'auto',
					marginBlock: vars.space['12'],
					marginInline: vars.space['12'],
				},
				listBox: {
					maxBlockSize: 'none',
					overscrollBehavior: 'contain',
				},
			},
		},
		size: {
			medium: {
				control: {
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.medium),
					blockSize: vars.controlSize['40'],
					fontSize: FONT_METRIC_SCALE[16].fontSize,
				},
				textInput: {
					blockSize: vars.controlSize['40'],
					paddingInlineEnd: vars.space['12'],
					paddingInlineStart: vars.space['12'],
				},
				trigger: {
					...comboboxToggleSizes.medium,
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.medium),
				},
				clearButton: {
					...comboboxClearSizes.medium,
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.medium),
				},
				loadMoreItem: {
					minBlockSize: vars.controlSize['40'],
					paddingBlock: vars.space['8'],
					paddingInline: vars.space['12'],
				},
				trayTrigger: {
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.medium),
					paddingInlineEnd: vars.space['12'],
					paddingInlineStart: vars.space['12'],
				},
				item: {
					fontSize: FONT_METRIC_SCALE[16].fontSize,
					letterSpacing: FONT_METRIC_SCALE[16].letterSpacing,
					lineHeight: FONT_METRIC_SCALE[16].lineHeight,
					minBlockSize: vars.controlSize['40'],
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.medium),
					paddingBlock: vars.space['8'],
					paddingInline: vars.space['12'],
				},
			},
			small: {
				control: {
					...touchInputTypography,
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.small),
					blockSize: vars.controlSize['32'],
					fontSize: FONT_METRIC_SCALE[14].fontSize,
					letterSpacing: FONT_METRIC_SCALE[14].letterSpacing,
					lineHeight: FONT_METRIC_SCALE[14].lineHeight,
				},
				textInput: {
					blockSize: vars.controlSize['32'],
					paddingInlineEnd: vars.space['8'],
					paddingInlineStart: vars.space['8'],
				},
				trigger: {
					...comboboxToggleSizes.small,
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.small),
				},
				clearButton: {
					...comboboxClearSizes.small,
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.small),
				},
				loadMoreItem: {
					minBlockSize: vars.controlSize['32'],
					paddingBlock: vars.space['4'],
					paddingInline: vars.space['8'],
				},
				trayTrigger: {
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.small),
					paddingInlineEnd: vars.space['8'],
					paddingInlineStart: vars.space['8'],
				},
				item: {
					fontSize: FONT_METRIC_SCALE[14].fontSize,
					letterSpacing: FONT_METRIC_SCALE[14].letterSpacing,
					lineHeight: FONT_METRIC_SCALE[14].lineHeight,
					minBlockSize: vars.controlSize['32'],
					vars: iconSizeVars(FIELD_CONTROL_ICON_SIZE.small),
					paddingBlock: vars.space['4'],
					paddingInline: vars.space['12'],
				},
			},
		},
	},
} as const satisfies SlottedConfigInput;

/**
 * Slotted recipe for the combobox anatomy. Internal — not exported from a public entrypoint.
 */
export const comboboxRecipe = recipe(comboboxConfig);

/** Allowed `presentation` values for the combobox recipe. */
export type ComboboxPresentation = keyof typeof comboboxConfig.variants.presentation;

/** Allowed `size` values for the combobox recipe. */
export type ComboboxSize = keyof typeof comboboxConfig.variants.size;
