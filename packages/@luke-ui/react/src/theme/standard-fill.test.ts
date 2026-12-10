import { describe, expect, it } from 'vite-plus/test';
import { defineTheme } from '../exports/theme/compiler.js';
import { paperTheme } from './__fixtures__/paper.js';
import { tactileTheme } from './__fixtures__/tactile.js';
import { extractValue, splitBlocks, testTypography } from './__fixtures__/theme-css.js';
import { compositeEncodedSrgb, contrastRatio, parseColor } from './color.js';
import {
	INTERACTION_HOVER_TO_PRESSED_VISIBILITY,
	INTERACTION_HOVER_VISIBILITY,
	STANDARD_FILL_FINISH_HEADROOM,
	STANDARD_FILL_MAX_WEIGHT,
	STANDARD_FILL_VISIBILITY,
	TEXT_RATIO,
} from './contrast-policy.js';
import type { ThemeInput } from './define-theme.js';
import { TINT_BACKGROUNDS, solveInteractionTints } from './interaction-tints.js';
import { oklabDeltaE } from './scale.js';
import type { SemanticColorValues } from './semantic-map.js';
import { STANDARD_FILL_VAR_NAME } from './standard-fill-vars.js';
import { solveStandardFill } from './standard-fill.js';

const SUBTLE = '--luke-color-background-neutral-subtle';
const TINT_PATTERN = /^oklch\(0 0 0 \/ ([\d.]+)\)$/;
const COLOR_DECLARATION_PATTERN = /--luke-(color-[\w-]+): ([^;]+);/g;

function compile(input: ThemeInput) {
	return splitBlocks(defineTheme(input));
}

/** Reads a mode rule's emitted colour contract back into the compiler's own path keys. */
function colorValues(block: string): SemanticColorValues {
	const values: Record<string, string> = {};
	for (const [, name, value] of block.matchAll(COLOR_DECLARATION_PATTERN)) {
		if (name === undefined || value === undefined) continue;
		values[name.replaceAll('-', '.')] = value;
	}
	return values as SemanticColorValues;
}

function tintAlpha(block: string, state: 'hover' | 'pressed'): number {
	const value = extractValue(block, `--luke-interaction-tint-${state}`);
	const match = TINT_PATTERN.exec(value);
	if (match?.[1] === undefined) throw new Error(`unexpected tint ${value}`);
	return Number(match[1]);
}

/** Measures the emitted light fill from the emitted CSS alone, not from the solver's own report. */
function measureLightFill(block: string) {
	const values = colorValues(block);
	const fill = parseColor(extractValue(block, STANDARD_FILL_VAR_NAME));
	const black = { l: 0, c: 0, h: 0 };
	const hover = compositeEncodedSrgb(black, fill, tintAlpha(block, 'hover'));
	const pressed = compositeEncodedSrgb(black, fill, tintAlpha(block, 'pressed'));
	const colour = (path: keyof SemanticColorValues) => parseColor(values[path] ?? '');
	const base = colour('color.background.surface.base');
	const solid = colour('color.background.neutral.solid.rest');
	return {
		contrast: Math.min(
			...(['color.foreground.primary', 'color.foreground.danger.rest'] as const).flatMap(
				(label) => {
					return [fill, hover, pressed].map((layer) => contrastRatio(colour(label), layer));
				},
			),
		),
		fill,
		hoverToPressed: oklabDeltaE(hover, pressed),
		restToHover: oklabDeltaE(fill, hover),
		separation: Math.min(...TINT_BACKGROUNDS.map((path) => oklabDeltaE(fill, colour(path)))),
		subtle: colour('color.background.neutral.subtle'),
		weight: oklabDeltaE(fill, base) / oklabDeltaE(solid, base),
	};
}

function expectValidLightFill(block: string) {
	const measured = measureLightFill(block);
	expect(measured.fill.l).toBeLessThan(measured.subtle.l);
	expect(measured.separation).toBeGreaterThanOrEqual(STANDARD_FILL_VISIBILITY);
	expect(measured.weight).toBeLessThanOrEqual(STANDARD_FILL_MAX_WEIGHT);
	expect(measured.contrast).toBeGreaterThanOrEqual(TEXT_RATIO + STANDARD_FILL_FINISH_HEADROOM);
	expect(measured.restToHover).toBeGreaterThanOrEqual(INTERACTION_HOVER_VISIBILITY);
	expect(measured.hoverToPressed).toBeGreaterThanOrEqual(INTERACTION_HOVER_TO_PRESSED_VISIBILITY);
}

const shippedThemes = { paper: paperTheme, tactile: tactileTheme };

describe('standard Button fill', () => {
	for (const [name, theme] of Object.entries(shippedThemes)) {
		it(`solves a light fill in ${name} that separates, stays light, and keeps labels readable`, () => {
			const { baseLight, explicitLight } = compile(theme);
			expectValidLightFill(baseLight);
			expect(extractValue(explicitLight, STANDARD_FILL_VAR_NAME)).toBe(
				extractValue(baseLight, STANDARD_FILL_VAR_NAME),
			);
		});

		it(`keeps neutral.subtle as the dark fill in ${name}`, () => {
			const { explicitDark, mediaDark } = compile(theme);
			for (const block of [mediaDark, explicitDark]) {
				expect(extractValue(block, STANDARD_FILL_VAR_NAME)).toBe(extractValue(block, SUBTLE));
			}
		});

		it(`emits the private fill per mode and never theme-wide in ${name}`, () => {
			const { baseLight, explicitDark, explicitLight, mediaDark, themeWide } = compile(theme);
			for (const block of [baseLight, explicitLight, mediaDark, explicitDark]) {
				expect(block).toContain(`${STANDARD_FILL_VAR_NAME}: `);
			}
			expect(themeWide).not.toContain(STANDARD_FILL_VAR_NAME);
		});
	}

	it('derives its fill from a custom neutral instead of a fixed offset', () => {
		const warm = compile({
			color: { accent: '#3b82f6', neutral: { style: 'warm' } },
			name: 'warm-neutral',
			typography: testTypography,
		});
		const paper = compile(paperTheme);
		expectValidLightFill(warm.baseLight);
		// It carries the neutral's hue, and lands on its own lightness.
		const warmFill = parseColor(extractValue(warm.baseLight, STANDARD_FILL_VAR_NAME));
		expect(warmFill.h).toBeCloseTo(parseColor(extractValue(warm.baseLight, SUBTLE)).h, 0);
		expect(extractValue(warm.baseLight, STANDARD_FILL_VAR_NAME)).not.toBe(
			extractValue(paper.baseLight, STANDARD_FILL_VAR_NAME),
		);
	});

	it('falls back to neutral.subtle, without throwing, when the theme has no valid light fill', () => {
		// A greyer canvas leaves the pressed tint too little contrast for the lightest separating fill.
		// The theme still compiles, as it did before the private fill existed.
		const { baseLight } = compile({
			color: {
				accent: '#3b82f6',
				neutral: { dark: 'oklch(0.25 0.02 210)', light: 'oklch(0.98 0.01 80)' },
			},
			name: 'no-valid-fill',
			typography: testTypography,
		});
		expect(extractValue(baseLight, STANDARD_FILL_VAR_NAME)).toBe(extractValue(baseLight, SUBTLE));
	});

	it('reports why it fell back, and keeps the fill valid otherwise', () => {
		const { baseLight } = compile(paperTheme);
		const values = colorValues(baseLight);
		const tints = solveInteractionTints('light', values);
		const solved = solveStandardFill('light', values, tints);
		expect(solved.outcome).toBe('solved');
		expect(solved.reason).toBeNull();
		expect(solved.value).toBe(extractValue(baseLight, STANDARD_FILL_VAR_NAME));

		// A mid-grey primary label cannot keep 4.5:1 over any fill that separates.
		const weakLabel = { ...values, 'color.foreground.primary': 'oklch(0.55 0 0)' } as const;
		const fallback = solveStandardFill('light', weakLabel, tints);
		expect(fallback.outcome).toBe('fallback');
		expect(fallback.value).toBe(values['color.background.neutral.subtle']);
		expect(fallback.reason).toMatch(/4\.5:1/);
	});

	it('returns neutral.subtle in dark mode', () => {
		const { mediaDark } = compile(tactileTheme);
		const values = colorValues(mediaDark);
		const dark = solveStandardFill('dark', values, solveInteractionTints('dark', values));
		expect(dark.outcome).toBe('unchanged');
		expect(dark.value).toBe(values['color.background.neutral.subtle']);
	});
});
