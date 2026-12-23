import { vars } from '@luke-ui/react/theme';
import { assert, expect, test } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/context';
// The custom control from the custom components guide. Rendering the docs example, not a copy,
// keeps what the guide teaches and what this suite checks the same.
import FilterChips from '../../../../../../apps/docs/src/examples/custom-components/filter-chip.js';
import {
	INTERACTION_HOVER_TO_PRESSED_VISIBILITY,
	INTERACTION_HOVER_VISIBILITY,
	TEXT_RATIO,
	UI_RATIO,
} from '../../theme/contrast-policy.js';
import { oklabDeltaE } from '../../theme/scale.js';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { contrastRatio, paintedColor, relativeLuminance } from '../test-utils/painted-color.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { lowestRenderedTextContrast } from '../test-utils/rendered-contrast.js';
import { renderedFill } from '../test-utils/rendered-fill.js';
import { resolvedColor } from '../test-utils/surface-colors.js';
import { pressPointer, releasePointer } from '../test-utils/visual.js';

function chipNamed(name: string) {
	const chip = page.getByRole('button', { name }).element();
	assert(chip instanceof HTMLElement);
	return chip;
}

/** What someone sees of a chip: its painted fill, its text contrast, and its border. */
async function appearanceOf(chip: HTMLElement) {
	const surface = paintedColor(getComputedStyle(document.body).backgroundColor);
	const border = getComputedStyle(chip).borderTopColor;
	return {
		border,
		borderContrast: contrastRatio(
			relativeLuminance(paintedColor(border)),
			relativeLuminance(surface),
		),
		fill: await renderedFill(chip),
		textContrast: await lowestRenderedTextContrast(chip),
	};
}

for (const appearance of visualAppearances) {
	const { mode, theme } = appearance;

	// One chip rests on the base surface and the other on the accent subtle fill.
	for (const name of ['Unread', 'Flagged']) {
		test(`the guide's ${name} filter chip shows hover and press, and stays readable, in ${theme} ${mode}`, async () => {
			const { container } = render(<FilterChips />, { appearance });
			const chip = chipNamed(name);
			const rest = await appearanceOf(chip);

			await userEvent.hover(chip);
			await expect.poll(() => getComputedStyle(chip).backgroundImage).not.toBe('none');
			const hover = await appearanceOf(chip);
			const hoverLayer = getComputedStyle(chip).backgroundImage;

			await pressPointer(chip);
			let pressed: typeof rest;
			try {
				await expect.poll(() => getComputedStyle(chip).backgroundImage).not.toBe(hoverLayer);
				pressed = await appearanceOf(chip);
			} finally {
				await releasePointer();
			}

			expect(oklabDeltaE(rest.fill, hover.fill)).toBeGreaterThanOrEqual(
				INTERACTION_HOVER_VISIBILITY,
			);
			expect(oklabDeltaE(hover.fill, pressed.fill)).toBeGreaterThanOrEqual(
				INTERACTION_HOVER_TO_PRESSED_VISIBILITY,
			);
			for (const [state, seen] of Object.entries({ hover, pressed, rest })) {
				expect(seen.textContrast, `${state} text`).toBeGreaterThanOrEqual(TEXT_RATIO);
				expect(seen.borderContrast, `${state} border`).toBeGreaterThanOrEqual(UI_RATIO);
			}
			const { control } = vars.color.border;
			expect([rest.border, hover.border, pressed.border]).toEqual(
				[control.rest, control.hover, control.pressed].map((token) => {
					return resolvedColor(token, container);
				}),
			);
		});
	}

	test(`the guide's filter chips have no axe violations in ${theme} ${mode}`, async () => {
		const { container } = render(<FilterChips />, { appearance });

		await expectNoAxeViolations(container);
	});

	test(`the guide's filter chip shows a keyboard focus ring in ${theme} ${mode}`, async () => {
		const { container } = render(<FilterChips />, { appearance });
		const chip = chipNamed('Unread');
		expect(getComputedStyle(chip).outlineStyle).toBe('none');

		await userEvent.tab();

		expect(document.activeElement).toBe(chip);
		const ring = getComputedStyle(chip);
		expect(ring.outlineStyle).toBe('solid');
		expect(ring.outlineWidth).toBe('2px');
		expect(ring.outlineColor).toBe(resolvedColor(vars.color.focus, container));
	});

	test(`the guide's disabled filter chip fades and ignores the pointer in ${theme} ${mode}`, async () => {
		render(<FilterChips />, { appearance });
		const chip = chipNamed('Archived');
		expect(Number(getComputedStyle(chip).opacity)).toBeLessThan(1);
		const rest = await appearanceOf(chip);

		await userEvent.hover(chip, { force: true });
		expect(chip.matches(':hover')).toBe(true);
		expect(await appearanceOf(chip)).toEqual(rest);

		const point = await pressPointer(chip);
		try {
			expect(await appearanceOf(chip)).toEqual(rest);
		} finally {
			await releasePointer(point);
		}
		expect(chip.getAttribute('aria-pressed')).toBe('false');
	});
}
