import { Grid, GridItem } from '@luke-ui/react/grid';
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

const sceneStyle = {
	backgroundColor: vars.color.background.surface.subdued,
	borderRadius: vars.radius.surface,
	color: vars.color.foreground.primary,
	padding: vars.space['16'],
} as const;

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator: scene } = render(
			<div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['16'] }}>
				<Grid columns={4} gap="space.8" style={{ ...sceneStyle, inlineSize: '36rem' }}>
					<GridItem column="span 2" style={itemStyle}>
						Wide
					</GridItem>
					<span style={itemStyle}>A</span>
					<span style={itemStyle}>B</span>
					<span style={itemStyle}>C</span>
					<span style={itemStyle}>D</span>
					<GridItem column="span 2" style={itemStyle}>
						Wide again
					</GridItem>
				</Grid>
				<Grid
					columns="repeat(auto-fit, minmax(min(10rem, 100%), 1fr))"
					gap="space.8"
					style={{ ...sceneStyle, inlineSize: '36rem' }}
				>
					<span style={itemStyle}>Auto one</span>
					<span style={itemStyle}>Auto two</span>
					<span style={itemStyle}>Auto three</span>
					<span style={itemStyle}>Auto four</span>
				</Grid>
				<Grid
					areas={['a a b', 'c d b']}
					columns="1fr 1fr 8rem"
					gap="space.8"
					rows="auto 4rem"
					style={{ ...sceneStyle, inlineSize: '36rem' }}
				>
					<GridItem area="a" style={itemStyle}>
						Area A
					</GridItem>
					<GridItem area="b" style={itemStyle}>
						Area B
					</GridItem>
					<GridItem area="c" style={itemStyle}>
						Area C
					</GridItem>
					<GridItem area="d" style={itemStyle}>
						Area D
					</GridItem>
				</Grid>
			</div>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'grid/kitchen-sink', appearance);
	}
});
