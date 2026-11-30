import { Box } from '@luke-ui/react/box';
import { Container } from '@luke-ui/react/container';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { test, afterEach } from 'vite-plus/test';
import { page } from 'vite-plus/test/context';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance } from '../test-utils/visual.js';

afterEach(async () => {
	await page.viewport(1024, 800);
});

const sizes = ['container.448', 'container.672', 'container.896'] as const;

test('fixed maximum inline sizes', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator: scene } = render(
			<div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['12'] }}>
				{sizes.map((maxInlineSize) => (
					<Container key={maxInlineSize} maxInlineSize={maxInlineSize} paddingInline="space.16">
						<Box
							backgroundColor="surface.base"
							borderColor="decorative"
							borderRadius="detail"
							borderStyle="solid"
							borderWidth="thin"
							padding="space.12"
						>
							<Text>{maxInlineSize}</Text>
						</Box>
					</Container>
				))}
			</div>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'container/fixed-sizes', appearance);
	}
});
