import { Code } from '@luke-ui/react/code';
import { Text } from '@luke-ui/react/text';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance, Stack } from '../test-utils/visual.js';

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(
			<Stack width="20rem">
				<Text>
					Run <Code>npm install</Code> to install dependencies.
				</Text>
				<Text typography="lead">
					The <Code>useTheme</Code> hook tracks the active theme.
				</Text>
				<Text typography="caption">
					Set <Code>data-color-mode</Code> on the root element.
				</Text>
			</Stack>,
			{ appearance },
		);

		await captureVisualAppearance(locator, 'code/kitchen-sink', appearance);
	}
});
