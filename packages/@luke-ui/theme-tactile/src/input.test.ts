import { defineTheme, ThemeInteractionTintError } from '@luke-ui/react/theme/compiler';
import { describe, expect, test } from 'vite-plus/test';
import { theme } from './input.js';

const ROLES = ['neutral', 'accent', 'info', 'success', 'warning', 'danger'] as const;

/** Every value the stylesheet assigns to `variable`, in source order. */
function declaredValues(css: string, variable: string): Array<string> {
	return [...css.matchAll(new RegExp(`${variable}: ([^;]+);`, 'g'))].map((match) => match[1]!);
}

test('the published input passes every hard contrast gate in both modes', () => {
	expect(() => defineTheme(theme)).not.toThrow();
});

for (const role of ROLES) {
	test(`emits a literal ${role} on-solid colour in every mode block`, () => {
		const css = defineTheme(theme);
		const values = declaredValues(css, `--luke-color-foreground-${role}-on-solid`);

		// Light, the dark media query, and the explicit dark mode each declare the colour.
		expect(values.length).toBeGreaterThanOrEqual(3);
		expect(css).not.toContain(`--luke-color-foreground-${role}-on-solid-primary`);
		expect(css).not.toContain(`--luke-color-foreground-${role}-on-solid-secondary`);
		for (const value of values) expect(value).not.toContain('var(');
	});
}

describe('custom canvases composed from the published input', () => {
	for (const { mode, base } of [
		{
			mode: 'light',
			base: 'oklch(0.94 0 30)',
		},
		{
			mode: 'dark',
			base: 'oklch(0.28 0 30)',
		},
	] as const) {
		test(`rejects the ${mode} canvas when it makes the theme unsatisfiable`, () => {
			let caught: unknown;
			try {
				defineTheme({
					...theme,
					name: `tactile-custom-${mode}`,
					color: { ...theme.color, surface: { ...theme.color.surface, base: { [mode]: base } } },
				});
			} catch (error) {
				caught = error;
			}

			expect(caught).toBeInstanceOf(ThemeInteractionTintError);
			expect(caught).toHaveProperty('mode', mode);
		});
	}
});
