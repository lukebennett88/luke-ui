/**
 * Solves `color.foreground.placeholder`, the hint text of an empty field.
 */

import { contrastRatio, formatOklch, gamutMapOklch, parseColor } from './color.js';
import type { Oklch } from './color.js';
import { RATIO_HEADROOM, TEXT_RATIO } from './contrast-policy.js';
import { lightnessCandidates } from './lightness-candidates.js';
import { FAMILY_RUNG } from './scale.js';
import type { ScaleFamily } from './scale.js';

type ColorMode = 'light' | 'dark';

/**
 * Extra contrast, past {@link RATIO_HEADROOM}, that the search keeps. A field paints its recessed
 * `controlFinish` over its fill, which can shade the fill under the text. The surface-only contrast
 * gate does not see that.
 */
const FINISH_MARGIN = 0.15;

/** The inputs to {@link solvePlaceholderForeground}. */
interface SolvePlaceholderForegroundRequest {
	/** The three structural surfaces plus the six role subtle fills. */
	backgrounds: ReadonlyArray<Oklch>;
	/** The colour mode being solved for. */
	mode: ColorMode;
	/** The generated neutral family for this mode. Its foreground rung seeds the search. */
	neutral: ScaleFamily;
}

/**
 * Starting from the neutral foreground rung, which is `foreground.secondary`, moves lightness
 * toward the backgrounds (lighter in light mode, darker in dark mode). It keeps the last candidate
 * whose emitted colour clears {@link TEXT_RATIO}, plus headroom and {@link FINISH_MARGIN}, against
 * every background. The result keeps the neutral family's hue and chroma and has no more contrast
 * than `foreground.secondary`, so it reads as a hint beside entered text.
 */
export function solvePlaceholderForeground(params: SolvePlaceholderForegroundRequest): Oklch {
	const { backgrounds, mode, neutral } = params;
	const seed = neutral[FAMILY_RUNG.foreground];
	const target = TEXT_RATIO + RATIO_HEADROOM + FINISH_MARGIN;
	const emittedBackgrounds = backgrounds.map(emitted);

	let resolved = emitted(seed);
	for (const lightness of lightnessCandidates(seed.l, mode === 'light' ? 1 : 0)) {
		const candidate = emitted(gamutMapOklch({ l: lightness, c: seed.c, h: seed.h }));
		const worst = Math.min(
			...emittedBackgrounds.map((background) => contrastRatio(candidate, background)),
		);
		if (worst < target) return resolved;
		resolved = candidate;
	}
	return resolved;
}

function emitted(color: Oklch): Oklch {
	return parseColor(formatOklch(color));
}
