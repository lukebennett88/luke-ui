import { Heading } from '@luke-ui/react/heading';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance, Stack, variantValuesFor } from '../test-utils/visual.js';

const levels = variantValuesFor<typeof Heading, 'level'>()([1, 2, 3, 4, 5, 6]);

function HeadingScene() {
	return (
		<Stack width="40rem">
			{levels.map((level) => (
				<Heading key={level} level={level}>
					Level {level} heading
				</Heading>
			))}
			<Heading level={1} typography="display">
				Display heading
			</Heading>
		</Stack>
	);
}

test('levels', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<HeadingScene />, { appearance });
		await captureVisualAppearance(locator, 'heading/levels', appearance);
	}
});
