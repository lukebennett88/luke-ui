import { Em } from '@luke-ui/react/em';
import { Kbd } from '@luke-ui/react/kbd';
import { Strong } from '@luke-ui/react/strong';
import { Text } from '@luke-ui/react/text';
import type { CSSProperties } from 'react';
import { test } from 'vite-plus/test';
import { typeStyles } from '../../theme/type-styles.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisual, captureVisualAppearance, Stack } from '../test-utils/visual.js';

const rowStyle = {
	alignItems: 'baseline',
	display: 'flex',
	flexWrap: 'wrap',
	gap: '1rem',
} satisfies CSSProperties;

test('typography styles', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(
			<Stack width="40rem">
				<div style={rowStyle}>
					{typeStyles.map((typography) => (
						<Text key={typography} typography={typography}>
							{typography}
						</Text>
					))}
				</div>
				<div style={rowStyle}>
					<Text fontWeight="body">Body</Text>
					<Text fontWeight="label">Label</Text>
					<Text fontWeight="heading">Heading</Text>
					<Text fontWeight="emphasis">Emphasis</Text>
				</div>
				<Text fontWeight="emphasis" typography="body">
					Nested defaults and overrides: <Text typography="label">Label default</Text>{' '}
					<Text fontWeight="body" typography="label">
						Label with body weight
					</Text>{' '}
					<Text shouldInheritFont>Inherited emphasis</Text>
				</Text>
				<div style={rowStyle}>
					<Text color="primary">Primary</Text>
					<Text color="secondary">Secondary</Text>
					<Text color="accent">Accent</Text>
					<Text color="info">Info</Text>
					<Text color="success">Success</Text>
					<Text color="warning">Warning</Text>
					<Text color="danger">Danger</Text>
				</div>
				<Text>Trimmed by default</Text>
				<Text shouldDisableTrim>Trim disabled</Text>
			</Stack>,
			{ appearance },
		);

		await captureVisualAppearance(locator, 'text/type-scale', appearance);
	}
});

test('Em, Strong, and Kbd inheritance', { tags: ['visual'] }, async () => {
	const { locator } = render(
		<Stack width="24rem">
			<Text fontWeight="emphasis" typography="lead">
				Read the <Em>full</Em> guide, mark the <Strong>required</Strong> steps, then run{' '}
				<Kbd>Cmd+S</Kbd> to save.
			</Text>
			<Text typography="caption">
				A caption sentence with <Em>emphasis</Em>, <Strong>importance</Strong>, and a <Kbd>Tab</Kbd>{' '}
				key at a smaller size — the Kbd chip stays the same size as above.
			</Text>
		</Stack>,
	);

	await captureVisual(locator, 'text/em-strong-kbd-inheritance');
});
