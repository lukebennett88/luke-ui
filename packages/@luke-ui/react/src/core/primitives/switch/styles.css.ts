import { createVar, fallbackVar } from '@vanilla-extract/css';
import { vars } from '../../../theme/contract.css.js';
import { CHOICE_SIZES } from '../../sizing/choice-sizing.js';
import { focusRing } from '../../styles/focus-ring.js';
import type { RecipeSelection } from '../../styles/recipe-types.js';
import { recipe } from '../../styles/recipe.js';
import type { SlottedConfigInput } from '../../styles/recipe.js';
import { textLineHeight } from '../../text/recipe.css.js';
import { choiceForcedColors, chosenForcedSelectors } from '../field/choice-control.css.js';
import { inlineControlGap, inlineFieldIndent } from '../field/recipe.css.js';

const trackBlockSize = createVar();
const trackInlineSize = createVar();

const trackBorderWidth = '1px';
const thumbInset = '1px';

/** Space between the thumb and the track's inner edge, including the border. */
const thumbOffset = `calc(${trackBorderWidth} + ${thumbInset})`;
const thumbSize = `calc(${trackBlockSize} - 2 * ${thumbOffset})`;
/** How far the thumb moves along the track when the switch is on. */
const thumbTravel = `calc(${trackInlineSize} - ${trackBlockSize})`;
/** How much a pressed thumb stretches along the track, towards the side it would move to. */
const thumbStretch = `calc(${thumbSize} * 0.3)`;

// React Aria drops hover while the switch is disabled or read-only, and press while it is disabled,
// so only press needs a read-only guard. Hover and pressed stay separate so each has its own look.
/** Selects a part while the switch matches `state` and is hovered. */
function hovered(state = '') {
	return `${state}[data-hovered="true"] &`;
}

/** Selects a part while the switch matches `state` and is pressed. */
function pressed(state = '') {
	return `${state}[data-pressed="true"]:not([data-readonly="true"]) &`;
}

/** Sets the track size for a size variant. The track is 1.75 times as wide as it is tall. */
function sizeVars(blockSize: string) {
	return {
		vars: {
			[trackBlockSize]: blockSize,
			[trackInlineSize]: `calc(${blockSize} * 1.75)`,
			[inlineFieldIndent]: `calc(${trackInlineSize} + ${inlineControlGap})`,
		},
	};
}

const selectedForcedSelectors = chosenForcedSelectors('[data-selected="true"]');

const switchConfig = {
	slots: {
		root: {
			minInlineSize: 0,
		},
		control: {
			'@media': {
				'(forced-colors: active)': {
					...choiceForcedColors.indicator,
					selectors: {
						'[data-focus-visible="true"] &': choiceForcedColors.focusVisible,
						// The fill rule matches every on state that sets an author colour. Without it, the browser
						// turns the hover, pressed, and invalid fills `Canvas`, which hides the `HighlightText`
						// thumb. Disabled comes last so a disabled switch reads as disabled whether it is on or off.
						[selectedForcedSelectors]: choiceForcedColors.chosen,
						[choiceForcedColors.disabledSelector]: choiceForcedColors.disabled,
					},
				},
			},
			// Off, the track is filled with the control border colour; on, it is a solid fill with the
			// control finish. Hover and pressed change colour, so they stay distinct without materials.
			alignItems: 'center',
			backgroundColor: vars.color.border.control.rest,
			backgroundImage: 'none',
			// The finish spans the border too. From the padding box it would tile into the border and
			// repeat its lit top along the bottom edge.
			backgroundOrigin: 'border-box',
			blockSize: trackBlockSize,
			borderColor: vars.color.border.control.rest,
			borderRadius: vars.radius.full,
			borderStyle: 'solid',
			borderWidth: trackBorderWidth,
			boxShadow: vars.shadow.inset,
			boxSizing: 'border-box',
			display: 'inline-flex',
			flexShrink: 0,
			inlineSize: trackInlineSize,
			// Centres the track on the label's first line, whatever the inherited line height.
			marginBlock: `calc((${fallbackVar(textLineHeight, '1lh')} - ${trackBlockSize}) / 2)`,
			paddingInline: thumbInset,
			transitionDuration: vars.motion.feedback.duration,
			transitionProperty: 'background-color, background-image, border-color, box-shadow, opacity',
			transitionTimingFunction: vars.motion.feedback.easing,
			selectors: {
				'[data-disabled="true"] &': {
					opacity: vars.interaction.disabledOpacity,
				},
				'[data-focus-visible="true"] &': focusRing(),
				[`${hovered()}, ${pressed()}`]: {
					backgroundColor: vars.color.border.control.hover,
					borderColor: vars.color.border.control.hover,
				},
				'[data-invalid="true"] &': {
					borderColor: vars.color.border.danger.strong,
				},
				// `border.danger.strong` is the guaranteed 3:1 boundary, so an invalid track keeps it through
				// hover and press. The track fill and the thumb carry the feedback instead.
				[`${hovered('[data-invalid="true"]')}, ${pressed('[data-invalid="true"]')}`]: {
					borderColor: vars.color.border.danger.strong,
				},
				'[data-selected="true"] &': {
					backgroundColor: vars.color.background.accent.solid.rest,
					backgroundImage: vars.controlFinish.resting,
					borderColor: vars.color.background.accent.solid.rest,
					boxShadow: 'none',
				},
				[hovered('[data-selected="true"]')]: {
					backgroundColor: vars.color.background.accent.solid.hover,
					backgroundImage: vars.controlFinish.raised,
					borderColor: vars.color.background.accent.solid.hover,
				},
				[pressed('[data-selected="true"]')]: {
					backgroundColor: vars.color.background.accent.solid.pressed,
					backgroundImage: vars.controlFinish.recessed,
					borderColor: vars.color.background.accent.solid.pressed,
				},
				'[data-invalid="true"][data-selected="true"] &': {
					backgroundColor: vars.color.background.danger.solid.rest,
					borderColor: vars.color.border.danger.strong,
				},
				[hovered('[data-invalid="true"][data-selected="true"]')]: {
					backgroundColor: vars.color.background.danger.solid.hover,
					borderColor: vars.color.border.danger.strong,
				},
				[pressed('[data-invalid="true"][data-selected="true"]')]: {
					backgroundColor: vars.color.background.danger.solid.pressed,
					borderColor: vars.color.border.danger.strong,
				},
			},
		},
		thumb: {
			'@media': {
				'(forced-colors: active)': {
					backgroundColor: 'CanvasText',
					boxShadow: 'none',
					forcedColorAdjust: 'none',
					// The thumb opts out of forced colours to stay visible, so every state that sets an
					// author colour needs a system colour here. Disabled comes last.
					selectors: {
						'[data-invalid="true"] &': {
							backgroundColor: 'CanvasText',
						},
						'[data-selected="true"] &, [data-invalid="true"][data-selected="true"] &': {
							backgroundColor: 'HighlightText',
						},
						[choiceForcedColors.disabledSelector]: {
							backgroundColor: 'GrayText',
						},
					},
				},
				// The thumb stops sliding and stretching. Its colour still fades.
				'(prefers-reduced-motion: reduce)': {
					transitionProperty: 'background-color',
				},
			},
			alignItems: 'center',
			// Thumb contrast comes from the fills, never the shadow. `buildTheme` gates each pair at
			// build time, so every shipped and extended theme clears it: the off-state thumb on the
			// `border.control.rest` track at 3:1, and each `onSolid` thumb on its solid track at 4.5:1.
			backgroundColor: vars.color.background.surface.base,
			blockSize: thumbSize,
			boxShadow: vars.shadow.resting,
			borderRadius: vars.radius.full,
			display: 'inline-flex',
			flexShrink: 0,
			inlineSize: thumbSize,
			justifyContent: 'center',
			marginInlineStart: 0,
			transitionDuration: vars.motion.feedback.duration,
			transitionProperty: 'background-color, inline-size, margin-inline-start',
			transitionTimingFunction: vars.motion.feedback.easing,
			selectors: {
				// Pressing stretches the thumb rather than recolouring it, so it keeps its guaranteed
				// contrast with the track and the press stays visible without materials.
				[pressed()]: {
					inlineSize: `calc(${thumbSize} + ${thumbStretch})`,
				},
				'[data-selected="true"] &': {
					backgroundColor: vars.color.foreground.accent.onSolid,
					marginInlineStart: thumbTravel,
				},
				[pressed('[data-selected="true"]')]: {
					marginInlineStart: `calc(${thumbTravel} - ${thumbStretch})`,
				},
				'[data-invalid="true"][data-selected="true"] &': {
					backgroundColor: vars.color.foreground.danger.onSolid,
				},
			},
		},
	},
	defaultVariants: {
		size: 'medium',
	},
	variants: {
		size: {
			medium: { root: sizeVars(CHOICE_SIZES.medium) },
			small: { root: sizeVars(CHOICE_SIZES.small) },
		},
	},
} as const satisfies SlottedConfigInput;

/**
 * Slotted recipe for the Switch primitive anatomy. It is private: its slots depend on the Switch
 * parts and their state attributes.
 */
export const switchRecipe = recipe(switchConfig);

/** Outer variant selection for the Switch recipe. */
export type SwitchRecipeVariants = RecipeSelection<typeof switchRecipe>;
