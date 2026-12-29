import { Numeral } from '@luke-ui/react/numeral';
import { Text } from '@luke-ui/react/text';
import type { CSSProperties } from 'react';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance, Stack } from '../test-utils/visual.js';

const rowStyle = {
	display: 'flex',
	gap: '1.5rem',
} satisfies CSSProperties;

test('formats and typography', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(
			<Stack>
				<div style={rowStyle}>
					<Numeral value={120_000} />
					<Numeral abbreviate value={120_000} />
					<Numeral abbreviate="long" value={120_000} />
				</div>
				<div style={rowStyle}>
					<Numeral currency="AUD" precision={2} value={98.7654} />
					<Numeral format="percent" precision={1} value={0.982} />
					<Numeral unit="kilometer-per-hour" value={98} />
				</div>
				<div style={{ inlineSize: '10rem' } satisfies CSSProperties}>
					<Numeral
						color="accent"
						fontWeight="emphasis"
						textAlign="end"
						typography="heading3"
						value={12_345.67}
					/>
				</div>
				<Text elementType="p">
					Spend <Numeral currency="AUD" value={90.5} /> more for free delivery.
				</Text>
			</Stack>,
			{ appearance },
		);

		await captureVisualAppearance(locator, 'numeral/formats-typography', appearance);
	}
});
