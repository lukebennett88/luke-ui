/**
 * Solves the one adaptive interaction tint pair per colour mode: black in light, white in dark.
 * Alphas target today's opaque subtle hover and pressed over `surface.base`, then cap so every
 * gated foreground stays at AA over every surface and subtle rest with the tint on
 * top. Visibility floors in `contrast-policy.ts` reject a theme that can only pass by making the
 * states invisible: both floors hold over the three surfaces and the six subtle fills, and the
 * solver aims for a private margin above each. It creates that margin by lowering the hover alpha,
 * and never raises the pressed alpha past its contrast cap. Compositing uses encoded sRGB, matching
 * CSS.
 */

import { compositeEncodedSrgb, contrastRatio, formatOklch, parseColor } from './color.js';
import type { Oklch } from './color.js';
import {
	INTERACTION_HOVER_TO_PRESSED_VISIBILITY,
	INTERACTION_HOVER_VISIBILITY,
	SEMANTIC_ROLES,
	TEXT_RATIO,
	VISIBILITY_MARGIN,
} from './contrast-policy.js';
import {
	INTERACTION_HOVER_STRENGTH,
	INTERACTION_PRESSED_STRENGTH,
	mixInteractionState,
	oklabDeltaE,
} from './scale.js';
import type { SemanticColorValues } from './semantic-map.js';

type ColorMode = 'light' | 'dark';

/** The solved tint pair for one colour mode, ready to emit as theme values. */
export interface InteractionTintPair {
	/** CSS colour for hover, including alpha. */
	hover: string;
	/** CSS colour for pressed, including alpha. */
	pressed: string;
	/** Hover alpha before CSS formatting. */
	hoverAlpha: number;
	/** Pressed alpha before CSS formatting. */
	pressedAlpha: number;
	/** The smallest OKLab ΔE from a background to the hover composite over it, across every background. */
	hoverVisibility: number;
	/** The smallest OKLab ΔE from the hover to the pressed composite, across every background. */
	hoverToPressedVisibility: number;
}

/** One contrast miss under a candidate tint alpha. */
export interface InteractionTintContrastMiss {
	/** Token path of the background the tint was composited over. */
	background: string;
	/** Token path of the foreground that fell below AA. */
	foreground: string;
	/** Contrast ratio of the foreground over the tinted background. */
	ratio: number;
}

// A surface further from the middle of the lightness range leaves a stronger tint readable. The
// canvas and any authored surface can each be the limit, and subtle fills follow the canvas.
const SURFACE_ADVICE = {
	dark: { change: 'lower', surfaces: 'darker' },
	light: { change: 'raise', surfaces: 'lighter' },
} as const satisfies Record<ColorMode, { change: string; surfaces: string }>;

/**
 * Thrown when a theme cannot meet both the 4.5:1 tint contrast cap and the visibility floors. The
 * compiler must not silently weaken interaction feedback until it disappears.
 */
export class ThemeInteractionTintError extends Error {
	readonly mode: ColorMode;
	readonly maxAlpha: number;
	readonly targetHoverAlpha: number;
	readonly targetPressedAlpha: number;
	readonly limitingMiss: InteractionTintContrastMiss | null;
	readonly reason: string;

	constructor(input: {
		mode: ColorMode;
		maxAlpha: number;
		targetHoverAlpha: number;
		targetPressedAlpha: number;
		limitingMiss: InteractionTintContrastMiss | null;
		reason: string;
	}) {
		const { change, surfaces } = SURFACE_ADVICE[input.mode];
		const message = [
			`Use ${surfaces} surfaces in ${input.mode} mode: ${change} the lightness of color.surface.base.${input.mode} (or color.neutral.${input.mode}, if you set no color.surface.base), and of any color.surface.subdued.${input.mode} or color.surface.raised.${input.mode} you set.`,
			`Hover and pressed states cannot be built: ${input.reason}.`,
			input.limitingMiss === null
				? null
				: `Limiting pair: ${input.limitingMiss.foreground} on tinted ${input.limitingMiss.background} at ${input.limitingMiss.ratio.toFixed(3)}:1.`,
		]
			.filter((line) => line !== null)
			.join(' ');
		super(message);
		this.name = 'ThemeInteractionTintError';
		this.mode = input.mode;
		this.maxAlpha = input.maxAlpha;
		this.targetHoverAlpha = input.targetHoverAlpha;
		this.targetPressedAlpha = input.targetPressedAlpha;
		this.limitingMiss = input.limitingMiss;
		this.reason = input.reason;
	}
}

const WHITE: Oklch = { l: 1, c: 0, h: 0 };
const BLACK: Oklch = { l: 0, c: 0, h: 0 };
const ALPHA_SEARCH_STEPS = 1000;
const TINT_SURFACES = [
	'color.background.surface.base',
	'color.background.surface.subdued',
	'color.background.surface.raised',
] as const satisfies ReadonlyArray<keyof SemanticColorValues>;
const TINT_SUBTLE_FILLS = SEMANTIC_ROLES.map((role) => {
	return `color.background.${role}.subtle` as const;
});
// Everything a state layer can sit on: the three structural surfaces and the six subtle fills.
const TINT_BACKGROUNDS = [...TINT_SURFACES, ...TINT_SUBTLE_FILLS] as const satisfies ReadonlyArray<
	keyof SemanticColorValues
>;

/**
 * Solves hover and pressed tint strengths for one mode from its emitted colour values. Throws
 * {@link ThemeInteractionTintError} when the contrast cap and visibility floors cannot both hold.
 */
export function solveInteractionTints(
	mode: ColorMode,
	colorValues: SemanticColorValues,
): InteractionTintPair {
	const tint = mode === 'dark' ? WHITE : BLACK;
	const parsed = parseColorValues(colorValues);
	const base = colorAt(parsed, 'color.background.surface.base');
	const neutralSubtle = colorAt(parsed, 'color.background.neutral.subtle');
	const textPrimary = colorAt(parsed, 'color.foreground.primary');
	const targetHover = mixInteractionState(neutralSubtle, textPrimary, INTERACTION_HOVER_STRENGTH);
	const targetPressed = mixInteractionState(
		neutralSubtle,
		textPrimary,
		INTERACTION_PRESSED_STRENGTH,
	);
	const targetHoverAlpha = alphaMatchingTarget(tint, base, targetHover);
	const targetPressedAlpha = alphaMatchingTarget(tint, base, targetPressed);
	const contrastCap = contrastCapAlpha(mode, parsed, tint);
	const maxAlpha = contrastCap.maxAlpha;
	const pair = closestVisiblePair(parsed, tint, maxAlpha, targetHoverAlpha, targetPressedAlpha);
	if (pair === null) {
		throw new ThemeInteractionTintError({
			mode,
			maxAlpha,
			targetHoverAlpha,
			targetPressedAlpha,
			limitingMiss: contrastCap.limitingMiss,
			reason: 'no tint keeps both visible and text at 4.5:1',
		});
	}
	const { hoverAlpha, pressedAlpha } = pair;

	// Validate the emitted pair against the nominal floors, without the solver's margin.
	let hoverVisibility = Number.POSITIVE_INFINITY;
	let hoverToPressedVisibility = Number.POSITIVE_INFINITY;
	for (const path of TINT_BACKGROUNDS) {
		const background = colorAt(parsed, path);
		const hover = compositeEncodedSrgb(tint, background, hoverAlpha);
		const pressed = compositeEncodedSrgb(tint, background, pressedAlpha);
		const restToHover = oklabDeltaE(background, hover);
		const hoverToPressed = oklabDeltaE(hover, pressed);
		hoverVisibility = Math.min(hoverVisibility, restToHover);
		hoverToPressedVisibility = Math.min(hoverToPressedVisibility, hoverToPressed);
		if (restToHover < INTERACTION_HOVER_VISIBILITY) {
			throw new ThemeInteractionTintError({
				mode,
				maxAlpha,
				targetHoverAlpha,
				targetPressedAlpha,
				limitingMiss: contrastCap.limitingMiss,
				reason: `hover visibility ${restToHover.toFixed(3)} over ${path} is below the ${INTERACTION_HOVER_VISIBILITY} floor`,
			});
		}
		if (hoverToPressed < INTERACTION_HOVER_TO_PRESSED_VISIBILITY) {
			throw new ThemeInteractionTintError({
				mode,
				maxAlpha,
				targetHoverAlpha,
				targetPressedAlpha,
				limitingMiss: contrastCap.limitingMiss,
				reason: `hover-to-pressed visibility ${hoverToPressed.toFixed(3)} over ${path} is below the ${INTERACTION_HOVER_TO_PRESSED_VISIBILITY} floor`,
			});
		}
	}

	return {
		hover: formatOklch(tint, hoverAlpha),
		pressed: formatOklch(tint, pressedAlpha),
		hoverAlpha,
		pressedAlpha,
		hoverVisibility,
		hoverToPressedVisibility,
	};
}

function closestVisiblePair(
	colorValues: ParsedSemanticColors,
	tint: Oklch,
	maxAlpha: number,
	targetHoverAlpha: number,
	targetPressedAlpha: number,
): { hoverAlpha: number; pressedAlpha: number } | null {
	const maxStep = Math.floor(maxAlpha * ALPHA_SEARCH_STEPS);
	const contrastPairs = tintContrastPairs();
	let closest: { hoverAlpha: number; pressedAlpha: number } | null = null;
	let closestDistance = Number.POSITIVE_INFINITY;
	// Hover only ever drops below its target to make room for the pressed state. It rises past the
	// target only when the target itself is too faint to clear the rest-to-hover floor.
	let hoverLimitStep = Math.round(targetHoverAlpha * ALPHA_SEARCH_STEPS);
	let seenVisibleHover = false;

	for (let hoverStep = 0; hoverStep < maxStep; hoverStep++) {
		const hoverAlpha = hoverStep / ALPHA_SEARCH_STEPS;
		if (!meetsHoverVisibility(colorValues, tint, hoverAlpha)) continue;
		if (!seenVisibleHover) {
			seenVisibleHover = true;
			hoverLimitStep = Math.max(hoverLimitStep, hoverStep);
		}
		if (hoverStep > hoverLimitStep) break;

		let lowStep = hoverStep + 1;
		let highStep = maxStep;
		while (lowStep < highStep) {
			const midStep = Math.floor((lowStep + highStep) / 2);
			if (meetsStateVisibilityFloors(colorValues, tint, hoverAlpha, midStep / ALPHA_SEARCH_STEPS)) {
				highStep = midStep;
			} else {
				lowStep = midStep + 1;
			}
		}
		const minimumPressedStep = lowStep;
		const minimumPressed = minimumPressedStep / ALPHA_SEARCH_STEPS;
		if (
			!meetsStateVisibilityFloors(colorValues, tint, hoverAlpha, minimumPressed) ||
			firstContrastMiss(colorValues, tint, hoverAlpha, contrastPairs) !== null
		) {
			continue;
		}

		const pressedAlpha = nearestContrastSafePressedAlpha({
			colorValues,
			contrastPairs,
			hoverAlpha,
			maxStep,
			minimumPressedStep,
			targetPressedAlpha,
			tint,
		});
		if (pressedAlpha === null) continue;

		const distance =
			(hoverAlpha - targetHoverAlpha) ** 2 + (pressedAlpha - targetPressedAlpha) ** 2;
		if (distance < closestDistance) {
			closestDistance = distance;
			closest = { hoverAlpha, pressedAlpha };
		}
	}

	return closest;
}

function nearestContrastSafePressedAlpha({
	colorValues,
	contrastPairs,
	hoverAlpha,
	maxStep,
	minimumPressedStep,
	targetPressedAlpha,
	tint,
}: {
	colorValues: ParsedSemanticColors;
	contrastPairs: Array<{
		background: keyof SemanticColorValues;
		foreground: keyof SemanticColorValues;
	}>;
	hoverAlpha: number;
	maxStep: number;
	minimumPressedStep: number;
	targetPressedAlpha: number;
	tint: Oklch;
}): number | null {
	const targetStep = Math.round(targetPressedAlpha * ALPHA_SEARCH_STEPS);
	const preferredStep = Math.max(minimumPressedStep, Math.min(maxStep, targetStep));
	const maxOffset = Math.max(preferredStep - minimumPressedStep, maxStep - preferredStep);

	for (let offset = 0; offset <= maxOffset; offset++) {
		const candidates =
			offset === 0 ? [preferredStep] : [preferredStep - offset, preferredStep + offset];
		for (const step of candidates) {
			if (step < minimumPressedStep || step > maxStep) continue;
			const pressedAlpha = step / ALPHA_SEARCH_STEPS;
			if (!meetsStateVisibilityFloors(colorValues, tint, hoverAlpha, pressedAlpha)) continue;
			if (firstContrastMiss(colorValues, tint, pressedAlpha, contrastPairs) !== null) continue;
			return pressedAlpha;
		}
	}

	return null;
}

/** Whether the hover composite clears the rest-to-hover floor, and its margin, over every background. */
function meetsHoverVisibility(
	colorValues: ParsedSemanticColors,
	tint: Oklch,
	hoverAlpha: number,
): boolean {
	for (const path of TINT_BACKGROUNDS) {
		const background = colorAt(colorValues, path);
		const hover = compositeEncodedSrgb(tint, background, hoverAlpha);
		if (oklabDeltaE(background, hover) < INTERACTION_HOVER_VISIBILITY + VISIBILITY_MARGIN) {
			return false;
		}
	}
	return true;
}

/** Whether hover and pressed clear the hover-to-pressed floor, and its margin, over every background. */
function meetsStateVisibilityFloors(
	colorValues: ParsedSemanticColors,
	tint: Oklch,
	hoverAlpha: number,
	pressedAlpha: number,
): boolean {
	for (const path of TINT_BACKGROUNDS) {
		const background = colorAt(colorValues, path);
		const hover = compositeEncodedSrgb(tint, background, hoverAlpha);
		const pressed = compositeEncodedSrgb(tint, background, pressedAlpha);
		if (oklabDeltaE(hover, pressed) < INTERACTION_HOVER_TO_PRESSED_VISIBILITY + VISIBILITY_MARGIN) {
			return false;
		}
	}
	return true;
}

type ParsedSemanticColors = { [Path in keyof SemanticColorValues]: Oklch };

function parseColorValues(colorValues: SemanticColorValues): ParsedSemanticColors {
	const parsed = {} as ParsedSemanticColors;
	for (const path of Object.keys(colorValues) as Array<keyof SemanticColorValues>) {
		const value = colorValues[path];
		if (value === undefined) throw new Error(`buildTheme did not generate "${path}"`);
		// The backdrop may carry alpha, which the colour parser does not accept, and the tint
		// solver never reads it.
		if (path === 'color.background.backdrop') continue;
		parsed[path] = parseColor(value);
	}
	return parsed;
}

function colorAt(colorValues: ParsedSemanticColors, path: keyof SemanticColorValues): Oklch {
	const value = colorValues[path];
	if (value === undefined) throw new Error(`buildTheme did not generate "${path}"`);
	return value;
}

/** Alpha whose encoded-sRGB composite over `destination` is closest in OKLab to `target`. */
function alphaMatchingTarget(source: Oklch, destination: Oklch, target: Oklch): number {
	let bestAlpha = 0;
	let bestDistance = Number.POSITIVE_INFINITY;
	for (let step = 0; step <= ALPHA_SEARCH_STEPS; step++) {
		const alpha = step / ALPHA_SEARCH_STEPS;
		const distance = oklabDeltaE(compositeEncodedSrgb(source, destination, alpha), target);
		if (distance < bestDistance) {
			bestDistance = distance;
			bestAlpha = alpha;
		}
	}
	return bestAlpha;
}

/**
 * Largest alpha where every supported pair still clears {@link TEXT_RATIO}: surface and subtle-rest
 * text with the tint on top. A low Button on a solid paints that solid's own states instead.
 */
function contrastCapAlpha(
	mode: ColorMode,
	colorValues: ParsedSemanticColors,
	tint: Oklch,
): { maxAlpha: number; limitingMiss: InteractionTintContrastMiss | null } {
	const pairs = tintContrastPairs();
	let low = 0;
	let high = 1;
	let limitingMiss: InteractionTintContrastMiss | null = null;

	for (let iteration = 0; iteration < 24; iteration++) {
		const mid = (low + high) / 2;
		const miss = firstContrastMiss(colorValues, tint, mid, pairs);
		if (miss === null) {
			low = mid;
		} else {
			high = mid;
			limitingMiss = miss;
		}
	}

	// Re-check the floor of the passing band so a float that still fails is not returned.
	const verified = firstContrastMiss(colorValues, tint, low, pairs);
	if (verified !== null) {
		throw new ThemeInteractionTintError({
			mode,
			maxAlpha: 0,
			targetHoverAlpha: 0,
			targetPressedAlpha: 0,
			limitingMiss: verified,
			reason: 'even a zero-strength tint leaves a foreground below 4.5:1',
		});
	}

	return { maxAlpha: low, limitingMiss };
}

function firstContrastMiss(
	colorValues: ParsedSemanticColors,
	tint: Oklch,
	alpha: number,
	pairs: Array<{ background: keyof SemanticColorValues; foreground: keyof SemanticColorValues }>,
): InteractionTintContrastMiss | null {
	for (const { background, foreground } of pairs) {
		const tinted = compositeEncodedSrgb(tint, colorAt(colorValues, background), alpha);
		const ratio = contrastRatio(colorAt(colorValues, foreground), tinted);
		if (ratio < TEXT_RATIO) {
			return { background, foreground, ratio };
		}
	}
	return null;
}

function tintContrastPairs(): Array<{
	background: keyof SemanticColorValues;
	foreground: keyof SemanticColorValues;
}> {
	const subtleRests = SEMANTIC_ROLES.map((role) => {
		return `color.background.${role}.subtle` as const;
	});
	const surfaceBackgrounds = [...TINT_SURFACES, ...subtleRests];
	const surfaceForegrounds = [
		'color.foreground.primary',
		'color.foreground.secondary',
		...SEMANTIC_ROLES.flatMap((role) => {
			return (['rest', 'hover', 'pressed'] as const).map((state) => {
				return `color.foreground.${role}.${state}` as const;
			});
		}),
	] as const satisfies ReadonlyArray<keyof SemanticColorValues>;

	const pairs: Array<{
		background: keyof SemanticColorValues;
		foreground: keyof SemanticColorValues;
	}> = [];
	for (const background of surfaceBackgrounds) {
		for (const foreground of surfaceForegrounds) {
			pairs.push({ background, foreground });
		}
	}
	return pairs;
}
