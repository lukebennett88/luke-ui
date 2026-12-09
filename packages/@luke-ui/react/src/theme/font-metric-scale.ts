/**
 * The private typography metric scale behind the public type styles. It is resolved in TypeScript
 * and never emitted, so no `--luke-font-12-*` custom properties exist.
 *
 * Keys are the fixed font sizes (16 → 1rem). Multiple public type styles may share one step when they
 * differ by weight or family rather than size. Recipes that need raw metrics for geometry or
 * composite control chrome read this scale directly instead of borrowing a semantic text treatment.
 */

import { rem } from './rem.js';

type FontMetric = {
	fontSize: string;
	letterSpacing: string;
	lineHeight: string;
};

/**
 * The private typography metric steps, from the smallest ancillary size to display. Above 16px each
 * step is roughly a major third (1.25) to a perfect fourth (1.33) up from the last, and the
 * gap widens towards display so a page title reads as a different kind of text from a section
 * heading. Tracking tightens as size grows, because spacing that suits body text looks loose at
 * heading sizes.
 */
export const FONT_METRIC_SCALE = {
	12: { fontSize: rem(12), letterSpacing: '0.01em', lineHeight: rem(16) },
	14: { fontSize: rem(14), letterSpacing: '0', lineHeight: rem(20) },
	16: { fontSize: rem(16), letterSpacing: '0', lineHeight: rem(24) },
	20: { fontSize: rem(20), letterSpacing: '-0.005em', lineHeight: rem(28) },
	24: { fontSize: rem(24), letterSpacing: '-0.01em', lineHeight: rem(32) },
	32: { fontSize: rem(32), letterSpacing: '-0.02em', lineHeight: rem(40) },
	44: { fontSize: rem(44), letterSpacing: '-0.025em', lineHeight: rem(48) },
	64: { fontSize: rem(64), letterSpacing: '-0.03em', lineHeight: rem(68) },
} as const satisfies Record<number, FontMetric>;

/** A key on the private typography metric scale. */
export type FontMetricStep = keyof typeof FONT_METRIC_SCALE;
