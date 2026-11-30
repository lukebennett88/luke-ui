import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance, Stack } from '../test-utils/visual.js';
import { KitchenSinkDocument } from './prose.fixtures.js';

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(
			<Stack width="18rem">
				<KitchenSinkDocument />
			</Stack>,
			{ appearance },
		);

		await captureVisualAppearance(locator, 'prose/kitchen-sink', appearance);
	}
});
