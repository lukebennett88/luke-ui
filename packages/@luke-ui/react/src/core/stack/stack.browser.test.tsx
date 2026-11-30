import { Stack } from '@luke-ui/react/stack';
import { vars } from '@luke-ui/react/theme';
import { afterEach, test } from 'vite-plus/test';
import { page } from 'vite-plus/test/context';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance } from '../test-utils/visual.js';

afterEach(async () => {
	await page.viewport(1024, 800);
});

const itemStyle = {
	backgroundColor: vars.color.background.surface.base,
	borderRadius: vars.radius.detail,
	color: vars.color.foreground.primary,
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['12'],
} as const;

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator: scene } = render(
			<div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['16'] }}>
				<Stack
					gap="space.12"
					style={{
						backgroundColor: vars.color.background.surface.subdued,
						borderRadius: vars.radius.surface,
						color: vars.color.foreground.primary,
						padding: vars.space['16'],
					}}
				>
					<span style={itemStyle}>Block axis</span>
					<span style={itemStyle}>Required gap</span>
				</Stack>
				<Stack
					alignItems="center"
					gap="space.8"
					style={{
						backgroundColor: vars.color.background.surface.subdued,
						borderRadius: vars.radius.surface,
						color: vars.color.foreground.primary,
						padding: vars.space['16'],
					}}
				>
					<span style={itemStyle}>Aligned</span>
					<span style={itemStyle}>Items</span>
				</Stack>
				<Stack
					elementType="section"
					gap="0"
					style={{
						backgroundColor: vars.color.background.surface.subdued,
						borderRadius: vars.radius.surface,
						color: vars.color.foreground.primary,
						padding: vars.space['16'],
					}}
				>
					<span style={itemStyle}>Touching</span>
					<span style={itemStyle}>Items</span>
				</Stack>
				<div dir="rtl">
					<Stack
						gap="space.8"
						style={{
							backgroundColor: vars.color.background.surface.subdued,
							borderRadius: vars.radius.surface,
							color: vars.color.foreground.primary,
							padding: vars.space['16'],
						}}
					>
						<span style={itemStyle}>First</span>
						<span style={itemStyle}>Second</span>
					</Stack>
				</div>
			</div>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'stack/kitchen-sink', appearance);
	}
});
