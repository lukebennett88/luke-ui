import { ScrollFade } from '@luke-ui/react/scroll-fade';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance, Grid } from '../test-utils/visual.js';

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<ScrollFadeScene />, { appearance });
		await captureVisualAppearance(locator, 'scroll-mask/kitchen-sink', appearance);
	}
});

function ScrollFadeScene() {
	return (
		<Grid columns={2}>
			<ScrollFade aria-label="Inline topics" style={{ inlineSize: '10rem' }} padding="space.8">
				<span style={{ display: 'inline-block', inlineSize: '22rem', whiteSpace: 'nowrap' }}>
					Design tokens · Layout · Forms · Feedback · Typography
				</span>
			</ScrollFade>
			<ScrollFade
				aria-label="Block topics"
				axis="block"
				style={{ blockSize: '8rem', inlineSize: '12rem' }}
				padding="space.8"
			>
				<div style={{ display: 'grid', gap: vars.space['8'] }}>
					{['Overview', 'Installation', 'Theming', 'Layout', 'Forms', 'Feedback'].map((item) => (
						<Text key={item}>{item}</Text>
					))}
				</div>
			</ScrollFade>
		</Grid>
	);
}
