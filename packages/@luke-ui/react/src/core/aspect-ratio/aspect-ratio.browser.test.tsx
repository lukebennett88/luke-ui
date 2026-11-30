import { AspectRatio } from '@luke-ui/react/aspect-ratio';
import { vars } from '@luke-ui/react/theme';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance } from '../test-utils/visual.js';

const ratios = ['1 / 1', '4 / 3', '3 / 2', '16 / 9', '21 / 9'] as const;

const objectFits = ['cover', 'contain', 'fill', 'none', 'scale-down'] as const;

// Asymmetry distinguishes object-fit values.
const mediaSrc = `data:image/svg+xml,${encodeURIComponent(
	`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200">
		<rect width="200" height="200" fill="#1d4ed8"/>
		<rect x="200" width="200" height="200" fill="#f59e0b"/>
		<circle cx="100" cy="100" r="48" fill="#ffffff"/>
		<rect x="260" y="60" width="80" height="80" fill="#111827"/>
	</svg>`,
)}`;

test('media frame ratios and objectFit values', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator: scene } = render(
			<div style={{ display: 'grid', gap: vars.space['16'] }}>
				{ratios.map((ratio) => (
					<AspectRatio style={{ inlineSize: '18rem' }} key={ratio} ratio={ratio}>
						<img alt={`Ratio ${ratio}`} src={mediaSrc} />
					</AspectRatio>
				))}
				{objectFits.map((objectFit) => (
					<AspectRatio
						style={{ inlineSize: '18rem' }}
						key={objectFit}
						objectFit={objectFit}
						ratio="16 / 9"
					>
						<img alt={`objectFit ${objectFit}`} src={mediaSrc} />
					</AspectRatio>
				))}
			</div>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'aspect-ratio/media-frame', appearance);
	}
});
