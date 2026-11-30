import { Box } from '@luke-ui/react/box';
import { test } from 'vite-plus/test';
import { SEMANTIC_ROLES } from '../../theme/contrast-policy.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance } from '../test-utils/visual.js';

const RESTING_BACKGROUNDS = [
	...(['base', 'subdued', 'raised'] as const).map((surface) => `surface.${surface}` as const),
	...SEMANTIC_ROLES.flatMap((role) => [`${role}.subtle`, `${role}.solid`] as const),
];

test('backgrounds', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator: scene } = render(
			<Box display="flex" flexWrap="wrap" gap="space.8" padding="space.16">
				{RESTING_BACKGROUNDS.map((background) => (
					<Box
						backgroundColor={background}
						borderRadius="detail"
						key={background}
						padding="space.8"
					>
						{background}
					</Box>
				))}
			</Box>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'box/backgrounds', appearance);
	}
});
