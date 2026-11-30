import { Cluster } from '@luke-ui/react/cluster';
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
				<Cluster
					gap="space.8"
					style={{
						backgroundColor: vars.color.background.surface.subdued,
						borderRadius: vars.radius.surface,
						color: vars.color.foreground.primary,
						inlineSize: '14rem',
						padding: vars.space['16'],
					}}
				>
					<span style={itemStyle}>Wrapping</span>
					<span style={itemStyle}>Inline</span>
					<span style={itemStyle}>Items</span>
					<span style={itemStyle}>Share</span>
					<span style={itemStyle}>Space</span>
				</Cluster>
				<Cluster
					alignItems="stretch"
					gap="space.8"
					justifyContent="space-between"
					style={{
						backgroundColor: vars.color.background.surface.subdued,
						borderRadius: vars.radius.surface,
						color: vars.color.foreground.primary,
						padding: vars.space['16'],
					}}
				>
					<span style={itemStyle}>Start</span>
					<span style={itemStyle}>End</span>
				</Cluster>
				<div dir="rtl">
					<Cluster
						elementType="ul"
						gap="space.8"
						style={{
							backgroundColor: vars.color.background.surface.subdued,
							borderRadius: vars.radius.surface,
							color: vars.color.foreground.primary,
							listStyle: 'none',
							margin: 0,
							padding: vars.space['16'],
						}}
					>
						<li style={itemStyle}>One</li>
						<li style={itemStyle}>Two</li>
						<li style={itemStyle}>Three</li>
					</Cluster>
				</div>
			</div>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'cluster/kitchen-sink', appearance);
	}
});
