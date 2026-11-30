import { Heading } from '@luke-ui/react/heading';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance } from '../test-utils/visual.js';

const itemStyle = {
	backgroundColor: vars.color.background.surface.base,
	borderRadius: vars.radius.detail,
	color: vars.color.foreground.primary,
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['12'],
} as const;

const rowStyle = {
	backgroundColor: vars.color.background.surface.subdued,
	borderRadius: vars.radius.surface,
	color: vars.color.foreground.primary,
	padding: vars.space['16'],
} as const;

function LockupScene() {
	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['16'] }}>
			<Lockup gap="space.8" style={{ ...rowStyle, inlineSize: '20rem' }}>
				<LockupRail>
					<span style={itemStyle}>Rail</span>
				</LockupRail>
				<LockupBody>A body that wraps beside a rail centred on its first line.</LockupBody>
				<LockupRail>
					<span style={itemStyle}>Rail</span>
				</LockupRail>
			</Lockup>
			<Lockup gap="space.8" style={{ ...rowStyle, inlineSize: '16rem' }}>
				<LockupRail>
					<span style={{ ...itemStyle, blockSize: '3rem', display: 'block' }} />
				</LockupRail>
				<LockupBody>
					A tall rail stays centred on the first line and makes the row taller.
				</LockupBody>
			</Lockup>
			<Lockup gap="space.12" railAlignment="center" style={{ ...rowStyle, inlineSize: '16rem' }}>
				<LockupRail>
					<span
						style={{ ...itemStyle, blockSize: '3rem', borderRadius: '50%', display: 'block' }}
					/>
				</LockupRail>
				<LockupBody>
					<Stack gap="space.4">
						<Text fontWeight="emphasis">Centred on the whole body</Text>
						<Text typography="caption">A second line</Text>
					</Stack>
				</LockupBody>
			</Lockup>
			<Heading level={2} style={{ ...rowStyle, inlineSize: '20rem' }}>
				<Lockup elementType="span" gap="space.8">
					<LockupRail>
						<span style={{ ...itemStyle, blockSize: '1rem', display: 'block' }} />
					</LockupRail>
					<LockupBody>A heading around a phrasing Lockup</LockupBody>
				</Lockup>
			</Heading>
			<div dir="rtl">
				<Lockup gap="space.8" style={rowStyle}>
					<LockupRail>
						<span style={itemStyle}>Rail</span>
					</LockupRail>
					<LockupBody>RTL</LockupBody>
				</Lockup>
			</div>
		</div>
	);
}

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<LockupScene />, { appearance });
		await captureVisualAppearance(locator, 'lockup/kitchen-sink', appearance);
	}
});
