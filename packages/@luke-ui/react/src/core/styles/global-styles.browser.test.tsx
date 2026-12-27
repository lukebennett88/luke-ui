import { vars } from '@luke-ui/react/theme';
import { expect, onTestFinished, test } from 'vite-plus/test';
import { page } from 'vite-plus/test/context';
import { paintedColor } from '../test-utils/painted-color.js';
import { render } from '../test-utils/render.js';
import { decodePng } from '../test-utils/rendered-contrast.js';

// The root is a size container, and containment on it stops a `<body>` background from reaching the
// canvas, so this measures the painted page rather than a computed style.
test('the base surface fills the page below short content', async () => {
	// Vitest's page stretches `<body>` to the viewport.
	document.body.style.minBlockSize = '0';
	onTestFinished(() => {
		document.body.style.removeProperty('min-block-size');
	});
	render(
		<>
			<p>Short page</p>
			<div
				data-testid="below-content"
				style={{ blockSize: 8, inlineSize: 8, insetBlockEnd: 0, position: 'fixed' }}
			/>
		</>,
		{ appearance: { mode: 'dark', theme: 'tactile' } },
	);
	const probe = page.getByTestId('below-content');
	expect(document.body.getBoundingClientRect().bottom).toBeLessThan(
		probe.element().getBoundingClientRect().top,
	);

	const screenshot = await page.screenshot({ element: probe, save: false });
	const [red, green, blue] = (await decodePng(screenshot)).data;

	const baseSurface = getComputedStyle(document.documentElement).getPropertyValue(
		vars.color.background.surface.base.slice('var('.length, -1),
	);
	expect([red, green, blue]).toEqual(paintedColor(baseSurface));
});
