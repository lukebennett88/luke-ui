// What Checkbox and Radio share: a line-height-sized control slot holding a small bordered
// indicator that fills with the accent once chosen. Each primitive spreads these into its own
// recipe, and adds its shape and mark. Switch draws its own track but shares the state selectors
// and forced-colours rules. Private: not exported.
import { createVar, fallbackVar } from '@vanilla-extract/css';
import { vars } from '../../../theme/contract.css.js';
import { FONT_METRIC_SCALE } from '../../../theme/font-metric-scale.js';
import { CHOICE_SIZES } from '../../sizing/choice-sizing.js';
import { focusRing } from '../../styles/focus-ring.js';
import { INTERACTION_STATE_LAYER_PROPERTY } from '../../styles/interaction-state-layer.js';
import { interactionStateLayer } from '../../styles/state-layer.css.js';
import { textLineHeight } from '../../text/recipe.css.js';
import { inlineControlGap, inlineFieldIndent } from './recipe.css.js';

const controlSize = createVar();
const indicatorSize = createVar();

// Disabled and read-only controls give no hover or press feedback.
const interactive = ':not([data-disabled="true"], [data-readonly="true"])';

/**
 * Selects a part while the control matches `state`, such as `[data-selected="true"]`. It adds no
 * specificity, so the last matching rule wins.
 */
export function whenState(state: string) {
	return `:where(${state}) &`;
}

/** As `whenState`, while the control is interactive and hovered. */
export function hovered(state = '') {
	return whenState(`${state}[data-hovered="true"]${interactive}`);
}

/** As `whenState`, while the control is interactive and pressed. */
export function pressed(state = '') {
	return whenState(`${state}[data-pressed="true"]${interactive}`);
}

/** Uses a restrained portion of the shared tint over the indicator's small base surface. */
function stateLayer(state: 'hover' | 'pressed') {
	const strength = state === 'hover' ? 60 : 80;
	return {
		vars: {
			[interactionStateLayer]: `color-mix(in srgb, ${vars.interaction.tint[state]} ${strength}%, transparent)`,
		},
	};
}

/** The control slot: as tall as a line of label text, so the indicator centres on the first line. */
export const choiceControl = {
	alignItems: 'center',
	blockSize: fallbackVar(textLineHeight, '1lh'),
	display: 'inline-flex',
	flexShrink: 0,
	inlineSize: controlSize,
	justifyContent: 'center',
} as const;

/** The root's custom properties for each size variant, including the label's inline indent. */
export const choiceSizeVars = {
	medium: {
		[controlSize]: FONT_METRIC_SCALE[16].lineHeight,
		[indicatorSize]: CHOICE_SIZES.medium,
		[inlineFieldIndent]: `calc(${controlSize} + ${inlineControlGap})`,
	},
	small: {
		[controlSize]: CHOICE_SIZES.medium,
		[indicatorSize]: CHOICE_SIZES.small,
		[inlineFieldIndent]: `calc(${controlSize} + ${inlineControlGap})`,
	},
} as const;

/**
 * The indicator at rest, without its shape. Unchosen, it is a field part; chosen, a solid fill with
 * the control finish. Hover and pressed change colour, so they stay distinct without materials.
 * It holds only its mark, which paints `currentColor`, so it sets no foreground context.
 */
export const choiceIndicator = {
	alignItems: 'center',
	backgroundColor: vars.color.background.surface.base,
	backgroundImage: `linear-gradient(${interactionStateLayer}, ${interactionStateLayer})`,
	// The finish spans the border too. From the padding box it would tile into the border and
	// repeat its lit top along the bottom edge.
	backgroundOrigin: 'border-box',
	blockSize: indicatorSize,
	borderColor: vars.color.border.control.rest,
	borderStyle: 'solid',
	borderWidth: vars.borderWidth.thin,
	color: vars.color.foreground.primary,
	display: 'inline-flex',
	inlineSize: indicatorSize,
	justifyContent: 'center',
	transitionDuration: vars.motion.feedback.duration,
	// No `color`: the mark appears with its fill's colour, not fading from the unchosen one.
	transitionProperty: `background-color, background-image, border-color, opacity, ${INTERACTION_STATE_LAYER_PROPERTY}`,
	transitionTimingFunction: vars.motion.feedback.easing,
} as const;

/**
 * The indicator's rules for each state. `chosen` selects the states that count as chosen. Later rules
 * win, so invalid comes last: `border.danger.strong` is the guaranteed 3:1 boundary, and an invalid
 * indicator keeps it through hover and press. The fill carries that feedback instead.
 */
export function choiceIndicatorSelectors(chosen: string) {
	const { accent, danger } = vars.color.background;
	const invalidChosen = `[data-invalid="true"]${chosen}`;
	return {
		[whenState('[data-disabled="true"]')]: { opacity: vars.interaction.disabledOpacity },
		[whenState('[data-focus-visible="true"]')]: focusRing(),
		[hovered()]: { ...stateLayer('hover'), borderColor: vars.color.border.control.hover },
		[pressed()]: { ...stateLayer('pressed'), borderColor: vars.color.border.control.pressed },
		[whenState(chosen)]: {
			backgroundColor: accent.solid.rest,
			backgroundImage: vars.controlFinish.resting,
			borderColor: accent.solid.rest,
			color: vars.color.foreground.accent.onSolid,
		},
		[hovered(chosen)]: {
			backgroundColor: accent.solid.hover,
			backgroundImage: vars.controlFinish.raised,
			borderColor: accent.solid.hover,
		},
		[pressed(chosen)]: {
			backgroundColor: accent.solid.pressed,
			backgroundImage: vars.controlFinish.recessed,
			borderColor: accent.solid.pressed,
		},
		[whenState('[data-invalid="true"]')]: { borderColor: vars.color.border.danger.strong },
		[whenState(invalidChosen)]: {
			backgroundColor: danger.solid.rest,
			color: vars.color.foreground.danger.onSolid,
		},
		[hovered(invalidChosen)]: { backgroundColor: danger.solid.hover },
		[pressed(invalidChosen)]: { backgroundColor: danger.solid.pressed },
	};
}

/**
 * Forced-colours rule for the indicator and the Switch track. Vanilla Extract writes conditional
 * rules after plain ones, and every state rule has the same specificity, so these win over all the
 * author colours above. Disabled comes last, so a disabled control reads as disabled whether it is
 * chosen or not.
 */
export function choiceForcedColors(chosen: string) {
	return {
		backgroundColor: 'Canvas',
		backgroundImage: 'none',
		borderColor: 'CanvasText',
		color: 'CanvasText',
		forcedColorAdjust: 'auto',
		selectors: {
			[whenState('[data-focus-visible="true"]')]: { outlineColor: 'Highlight' },
			[whenState(chosen)]: {
				backgroundColor: 'Highlight',
				borderColor: 'Highlight',
				color: 'HighlightText',
			},
			[whenState('[data-disabled="true"]')]: {
				backgroundColor: 'Canvas',
				borderColor: 'GrayText',
				color: 'GrayText',
				opacity: 1,
			},
		},
	} as const;
}
