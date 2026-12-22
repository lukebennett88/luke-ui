import { Bleed } from '@luke-ui/react/bleed';
import { Box } from '@luke-ui/react/box';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { afterEach, expect, test } from 'vite-plus/test';
import { page } from 'vite-plus/test/context';
import { breakpoints } from '../../theme/breakpoints.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance } from '../test-utils/visual.js';

afterEach(async () => {
	await page.viewport(1024, 800);
});

test('an edge overrides its axis at each breakpoint it sets', async () => {
	const { locator } = render(
		<Bleed
			data-testid="bleed"
			inline={{ initial: 'space.8', bp768: 'space.16' }}
			inlineStart={{ initial: '0', bp768: null }}
		/>,
	);
	const bleed = locator.getByTestId('bleed').element();
	const inlineMargins = () => {
		const { marginInlineEnd, marginInlineStart } = getComputedStyle(bleed);
		return { marginInlineEnd, marginInlineStart };
	};

	await page.viewport(breakpoints.bp768 - 1, 800);
	await expect.poll(inlineMargins).toEqual({ marginInlineEnd: '-8px', marginInlineStart: '0px' });
	await page.viewport(breakpoints.bp768, 800);
	await expect
		.poll(inlineMargins)
		.toEqual({ marginInlineEnd: '-16px', marginInlineStart: '-16px' });
});

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator: scene } = render(
			<div
				style={{
					backgroundColor: vars.color.background.surface.subdued,
					borderRadius: vars.radius.surface,
					display: 'flex',
					flexDirection: 'column',
					gap: vars.space['16'],
					padding: vars.space['24'],
				}}
			>
				<Box
					backgroundColor="surface.base"
					borderColor="decorative"
					borderRadius="detail"
					borderStyle="solid"
					borderWidth="thin"
					padding="space.16"
				>
					<Text>Inset</Text>
					<Bleed inline="space.16">
						<Box backgroundColor="accent.subtle" borderRadius="detail" padding="space.12">
							<Text>Bleed inline</Text>
						</Box>
					</Bleed>
				</Box>
				<Box
					backgroundColor="surface.base"
					borderColor="decorative"
					borderRadius="detail"
					borderStyle="solid"
					borderWidth="thin"
					padding="space.16"
				>
					<Bleed all="space.8" inlineStart="space.16">
						<Box backgroundColor="accent.subtle" borderRadius="detail" padding="space.12">
							<Text>Bleed edges</Text>
						</Box>
					</Bleed>
				</Box>
			</div>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'bleed/kitchen-sink', appearance);
	}
});
