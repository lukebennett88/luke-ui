import geistMetrics from '@capsizecss/metrics/geist';
import type { ThemeInput } from '@luke-ui/react/theme/compiler';
import { geistSerifMetrics } from './geist-serif-metrics.js';
import { THEME_NAME } from './name.js';

/**
 * Paper is a flat, hairline-bordered theme with a blue accent. It authors light status colours
 * and derives dark info, success, and warning from the same hues. Its text is Geist: Sans for body
 * copy, Serif for headings, and Mono for code. Geist Serif has a single weight, so headings are set
 * at 400. Compose this input with ordinary TypeScript to start from Paper.
 */
export const theme: ThemeInput = {
	color: {
		accent: { dark: 'oklch(0.48 0.11 250)', light: '#185281' },
		// Preserve the dark danger treatment; derive other dark feedback colours from their light sources.
		danger: { light: '#c0262e', dark: 'oklch(0.48 0.16 25)' },
		info: { light: '#1d39c4' },
		neutral: { dark: 'oklch(0.22 0.01 250)', light: '#ffffff' },
		success: { light: '#306317' },
		warning: { light: '#d89614' },
	},
	shadow: {
		dark: {
			floating: '0 4px 14px oklch(0.12 0.01 250 / 0.25)',
			overlay: '0 12px 36px oklch(0.12 0.01 250 / 0.32)',
			raised: 'none',
			inset: 'none',
			resting: 'none',
		},
		light: {
			floating: '0 4px 14px oklch(0.2 0.01 250 / 0.12)',
			overlay: '0 12px 36px oklch(0.2 0.01 250 / 0.16)',
			raised: 'none',
			inset: 'none',
			resting: 'none',
		},
	},
	name: THEME_NAME,
	radius: { control: 4 },
	typography: {
		fonts: {
			body: { family: "'Geist', system-ui, sans-serif", metrics: geistMetrics },
			code: "'Geist Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
			display: { family: "'Geist Serif', Georgia, serif", metrics: geistSerifMetrics },
		},
		// Geist Serif has only a 400 face, so a heavier heading weight would be synthesised.
		fontWeight: { heading: 400 },
	},
};
