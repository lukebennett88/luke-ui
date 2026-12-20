import bricolageGrotesqueMetrics from '@capsizecss/metrics/bricolageGrotesque';
import publicSansMetrics from '@capsizecss/metrics/publicSans';
import type { ThemeInput } from '../define-theme.js';

/**
 * The visual-test copy of Tactile, the theme `@luke-ui/theme-tactile` publishes. The two inputs are
 * independent and may diverge, except that the packed-consumer harness requires matching solid
 * fills, on-solid text, and control finish. Tactile has a teal accent, a neutral near-white light
 * canvas, lighter chromatic dark surfaces, and a restrained material lit from above. Both modes are
 * authored explicitly, so `defineTheme` uses each side as written.
 */
export const tactileTheme: ThemeInput = {
	// A convex face: a highlight band at the top and a shade band at the bottom, with a flat middle
	// where a label mostly sits. Solid, standard, and hovered or pressed low Buttons share it, and
	// pressed reverses it. White and black layers move a pale fill further than a dark one, so the
	// light shade is faint to keep a standard Button no heavier than a solid one, and the dark
	// highlight is faint for the same reason. Light recessed adds a lit lip at the bottom, because
	// its faint top shade barely darkens a pressed solid, while the lip barely shows on a pale face. The finish can still reach a label, so the rendered
	// contrast gate checks text over it at 4.5:1.
	controlFinish: {
		dark: {
			raised:
				'linear-gradient(to bottom, rgb(255 255 255 / 0.1), rgb(255 255 255 / 0) 30%, ' +
				'rgb(0 0 0 / 0) 66%, rgb(0 0 0 / 0.14))',
			recessed: 'linear-gradient(to bottom, rgb(0 0 0 / 0.14), rgb(0 0 0 / 0) 45%)',
			resting:
				'linear-gradient(to bottom, rgb(255 255 255 / 0.07), rgb(255 255 255 / 0) 30%, ' +
				'rgb(0 0 0 / 0) 66%, rgb(0 0 0 / 0.16))',
		},
		light: {
			raised:
				'linear-gradient(to bottom, rgb(255 255 255 / 0.16), rgb(255 255 255 / 0) 30%, ' +
				'rgb(0 0 0 / 0) 66%, rgb(0 0 0 / 0.025))',
			recessed:
				'linear-gradient(to bottom, rgb(0 0 0 / 0.03), rgb(0 0 0 / 0) 45%, ' +
				'rgb(255 255 255 / 0) 72%, rgb(255 255 255 / 0.12))',
			resting:
				'linear-gradient(to bottom, rgb(255 255 255 / 0.1), rgb(255 255 255 / 0) 30%, ' +
				'rgb(0 0 0 / 0) 66%, rgb(0 0 0 / 0.03))',
		},
	},
	color: {
		accent: { dark: 'oklch(0.45 0.1 200)', light: 'oklch(0.52 0.11 200)' },
		neutral: { dark: 'oklch(0.25 0.015 210)', light: 'oklch(0.985 0 0)' },
	},
	// Raised rungs: a faint top highlight and blurred shadows; a zero-blur offset would read as a
	// second edge. Inset: one soft shadow from above.
	shadow: {
		dark: {
			floating: '0 4px 12px oklch(0.05 0.01 220 / 0.38), 0 2px 4px oklch(0.05 0.01 220 / 0.22)',
			overlay: '0 12px 32px oklch(0.05 0.01 220 / 0.5), 0 4px 12px oklch(0.05 0.01 220 / 0.28)',
			raised:
				'inset 0 1px 0 rgb(255 255 255 / 0.1), 0 2px 4px oklch(0.05 0.01 220 / 0.5), ' +
				'0 4px 10px -2px oklch(0.05 0.01 220 / 0.36)',
			inset: 'inset 0 1px 3px oklch(0.05 0.01 220 / 0.45)',
			resting:
				'inset 0 1px 0 rgb(255 255 255 / 0.07), 0 1px 2px oklch(0.05 0.01 220 / 0.45), ' +
				'0 2px 5px -1px oklch(0.05 0.01 220 / 0.3)',
		},
		light: {
			floating: '0 4px 12px oklch(0.3 0.03 220 / 0.16), 0 2px 4px oklch(0.3 0.03 220 / 0.1)',
			overlay: '0 12px 32px oklch(0.3 0.03 220 / 0.2), 0 4px 12px oklch(0.3 0.03 220 / 0.12)',
			raised:
				'inset 0 1px 0 rgb(255 255 255 / 0.28), 0 2px 4px oklch(0.3 0.03 220 / 0.16), ' +
				'0 4px 10px -2px oklch(0.3 0.03 220 / 0.14)',
			inset: 'inset 0 1px 3px oklch(0.3 0.03 220 / 0.18)',
			resting:
				'inset 0 1px 0 rgb(255 255 255 / 0.2), 0 1px 2px oklch(0.3 0.03 220 / 0.18), ' +
				'0 2px 5px -1px oklch(0.3 0.03 220 / 0.1)',
		},
	},
	name: 'tactile',
	typography: {
		fonts: {
			body: { family: "'Public Sans', system-ui, sans-serif", metrics: publicSansMetrics },
			code: "'DM Mono', ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
			display: {
				family: "'Bricolage Grotesque', system-ui, sans-serif",
				metrics: bricolageGrotesqueMetrics,
			},
		},
	},
};
