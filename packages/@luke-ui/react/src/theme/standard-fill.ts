/**
 * Solves the private fill a standard Button paints, one per colour mode.
 *
 * `neutral.subtle` is a public token that Code, Kbd, `pre` and `Box` also paint, and it sits one step
 * from the canvas. As a Button face in light mode it can all but disappear on `surface.subdued`. The
 * solver leaves the token alone and finds a darker fill for the Button.
 *
 * Light mode walks the neutral subtle's hue and chroma toward black until the fill is
 * {@link STANDARD_FILL_VISIBILITY} from every surface and subtle fill, `neutral.subtle` included. It
 * validates the first fill that does:
 *
 * - It stays below a high Button in perceived weight ({@link STANDARD_FILL_MAX_WEIGHT}).
 * - `foreground.primary` and `foreground.danger.rest`, the two labels a standard Button paints, keep
 *   4.5:1 plus {@link STANDARD_FILL_FINISH_HEADROOM} over the fill at rest and under the solved hover
 *   and pressed tints. The headroom reserves room for the control finish, which the compiler cannot
 *   read.
 * - The tint still clears both interaction visibility floors over the fill.
 *
 * When that fill fails, or none separates, the solver does not throw. It falls back to
 * `neutral.subtle` and reports why, so a theme that compiled before keeps compiling.
 *
 * Dark mode keeps `neutral.subtle`. On Tactile, a fixed dark fill that clears the raised surface
 * leaves the white tint no room under its contrast cap.
 */

import {
	compositeEncodedSrgb,
	contrastRatio,
	formatOklch,
	gamutMapOklch,
	parseColor,
} from './color.js';
import type { Oklch } from './color.js';
import {
	CONTRAST_SEARCH_STEP,
	INTERACTION_HOVER_TO_PRESSED_VISIBILITY,
	INTERACTION_HOVER_VISIBILITY,
	STANDARD_FILL_FINISH_HEADROOM,
	STANDARD_FILL_MAX_WEIGHT,
	STANDARD_FILL_VISIBILITY,
	TEXT_RATIO,
	VISIBILITY_MARGIN,
} from './contrast-policy.js';
import {
	TINT_BACKGROUNDS,
	colorAt,
	interactionTintSource,
	parseColorValues,
} from './interaction-tints.js';
import type { InteractionTintPair } from './interaction-tints.js';
import { oklabDeltaE } from './scale.js';
import type { SemanticColorValues } from './semantic-map.js';

type ColorMode = 'light' | 'dark';

/** The labels a standard Button paints: the neutral tone's primary text and the danger tone's rest. */
const STANDARD_LABELS = [
	'color.foreground.primary',
	'color.foreground.danger.rest',
] as const satisfies ReadonlyArray<keyof SemanticColorValues>;

/** How the private fill was decided. */
type StandardFillOutcome =
	/** Light mode: a solved fill, darker than `neutral.subtle`. */
	| 'solved'
	/** Dark mode: `neutral.subtle`, by design. */
	| 'unchanged'
	/** Light mode: no valid fill, so `neutral.subtle`. {@link StandardFillSolution.reason} says why. */
	| 'fallback';

/** What the solver measures about one candidate fill. */
interface Measurement {
	separation: number;
	/** OKLab ΔE from `surface.base`, as a share of the neutral solid's. */
	weight: number;
	minimumContrast: number;
	restToHover: number;
	hoverToPressed: number;
}

/** The solved private standard fill for one colour mode. */
export interface StandardFillSolution {
	/** CSS colour to emit as the private fill. */
	value: string;
	outcome: StandardFillOutcome;
	/** Why the solver fell back. `null` unless `outcome` is `fallback`. */
	reason: string | null;
	/** The smallest OKLab ΔE from the fill to a surface or subtle fill, including `neutral.subtle`. */
	separation: number;
	/** The fill's OKLab ΔE from `surface.base`, as a share of the neutral solid's. */
	weight: number;
	/** The lowest label contrast over the fill at rest, hover and pressed. */
	minimumContrast: number;
}

/**
 * Solves the standard Button's resting fill for one mode from its emitted colour values and its
 * solved tint pair. Never throws for a theme that otherwise compiled.
 */
export function solveStandardFill(
	mode: ColorMode,
	colorValues: SemanticColorValues,
	tints: InteractionTintPair,
): StandardFillSolution {
	const parsed = parseColorValues(colorValues);
	const subtleValue = colorValues['color.background.neutral.subtle'];
	const subtle = colorAt(parsed, 'color.background.neutral.subtle');
	const tint = interactionTintSource(mode);
	const backgrounds = TINT_BACKGROUNDS.map((path) => colorAt(parsed, path));
	const labels = STANDARD_LABELS.map((path) => colorAt(parsed, path));
	const base = colorAt(parsed, 'color.background.surface.base');
	const solid = colorAt(parsed, 'color.background.neutral.solid.rest');
	const solidWeight = oklabDeltaE(solid, base);

	const measure = (fill: Oklch): Measurement => {
		const hover = compositeEncodedSrgb(tint, fill, tints.hoverAlpha);
		const pressed = compositeEncodedSrgb(tint, fill, tints.pressedAlpha);
		return {
			separation: Math.min(...backgrounds.map((background) => oklabDeltaE(fill, background))),
			weight: oklabDeltaE(fill, base) / solidWeight,
			minimumContrast: Math.min(
				...labels.flatMap((label) => {
					return [fill, hover, pressed].map((layer) => contrastRatio(label, layer));
				}),
			),
			restToHover: oklabDeltaE(fill, hover),
			hoverToPressed: oklabDeltaE(hover, pressed),
		};
	};

	if (mode === 'dark') {
		return { value: subtleValue, outcome: 'unchanged', reason: null, ...reported(measure(subtle)) };
	}

	const fallback = (reason: string): StandardFillSolution => {
		return { value: subtleValue, outcome: 'fallback', reason, ...reported(measure(subtle)) };
	};

	for (let step = 1; ; step++) {
		const lightness = subtle.l - step * CONTRAST_SEARCH_STEP;
		if (lightness <= 0) {
			return fallback(
				'no lightness below neutral.subtle separates from every surface and subtle fill',
			);
		}
		// Measure the emitted value, so 4-decimal rounding cannot move a passing fill below a gate.
		const fillValue = formatOklch(gamutMapOklch({ ...subtle, l: lightness }));
		const fill = parseColor(fillValue);
		const result = measure(fill);
		if (result.separation < STANDARD_FILL_VISIBILITY + VISIBILITY_MARGIN) continue;

		// A darker fill only costs weight and contrast, so the first separating fill is the only one worth
		// validating.
		const failure = firstFailure(result);
		if (failure !== null) return fallback(failure);
		return { value: fillValue, outcome: 'solved', reason: null, ...reported(result) };
	}
}

function firstFailure(result: Measurement): string | null {
	if (result.weight > STANDARD_FILL_MAX_WEIGHT) {
		return `the lightest separating fill weighs ${result.weight.toFixed(3)} of the neutral solid, above the ${STANDARD_FILL_MAX_WEIGHT} ceiling`;
	}
	if (result.minimumContrast < TEXT_RATIO + STANDARD_FILL_FINISH_HEADROOM) {
		return `the lightest separating fill leaves a label at ${result.minimumContrast.toFixed(3)}:1 with the tint on top, below ${TEXT_RATIO}:1 plus ${STANDARD_FILL_FINISH_HEADROOM} for the finish`;
	}
	if (result.restToHover < INTERACTION_HOVER_VISIBILITY + VISIBILITY_MARGIN) {
		return `the lightest separating fill leaves hover ${result.restToHover.toFixed(3)} from rest, below the ${INTERACTION_HOVER_VISIBILITY} floor`;
	}
	if (result.hoverToPressed < INTERACTION_HOVER_TO_PRESSED_VISIBILITY + VISIBILITY_MARGIN) {
		return `the lightest separating fill leaves pressed ${result.hoverToPressed.toFixed(3)} from hover, below the ${INTERACTION_HOVER_TO_PRESSED_VISIBILITY} floor`;
	}
	return null;
}

/** The measurements a solution reports, without the interaction steps only the gates read. */
function reported(
	result: Measurement,
): Pick<StandardFillSolution, 'minimumContrast' | 'separation' | 'weight'> {
	return {
		separation: result.separation,
		weight: result.weight,
		minimumContrast: result.minimumContrast,
	};
}
