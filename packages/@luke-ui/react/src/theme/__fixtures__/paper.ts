import geistMetrics from '@capsizecss/metrics/geist';
import type { ThemeInput } from '../define-theme.js';

/**
 * The visual-test copy of Paper. It may differ from the published input except for solid fills,
 * on-solid text, and control finish, which the material contrast suite measures. Its light status
 * sources supply the hues for the generated dark info, success, and warning counterparts.
 */
export const paperTheme: ThemeInput = {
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
	name: 'paper',
	radius: { control: 4 },
	typography: {
		fonts: {
			body: { family: "'Geist', system-ui, sans-serif", metrics: geistMetrics },
			code: "'Geist Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
			// Geist Serif has the same ascent, descent, line gap, and cap height as Geist, so the fixture
			// reuses Geist's metrics. The published theme carries metrics read from the Geist Serif file.
			display: { family: "'Geist Serif', Georgia, serif", metrics: geistMetrics },
		},
		// Geist Serif has only a 400 face, so a heavier heading weight would be synthesised.
		fontWeight: { heading: 400 },
	},
};
