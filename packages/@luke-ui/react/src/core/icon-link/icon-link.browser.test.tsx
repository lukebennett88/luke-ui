import { IconLink } from '@luke-ui/react/icon-link';
import type { JSX } from 'react';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance, Grid } from '../test-utils/visual.js';

function CustomStarIcon(): JSX.Element {
	return (
		<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
			<path
				d="M12 2 14.9 9.1 22 9.9 16.7 14.9 18.2 22 12 18.3 5.8 22 7.3 14.9 2 9.9 9.1 9.1Z"
				fill="currentColor"
			/>
		</svg>
	);
}

function IconLinkScene() {
	return (
		<Grid columns={4}>
			<IconLink aria-label="Add small" href="#" icon="add" size="small" />
			<IconLink aria-label="Add medium" href="#" icon="add" size="medium" />
			<IconLink aria-label="Disabled" href="#" icon="delete" isDisabled size="small" />
			<IconLink aria-label="Custom icon" href="#" icon={<CustomStarIcon />} />
			<IconLink aria-label="Standard" href="#" icon="add" />
			<IconLink aria-label="Low" href="#" icon="add" prominence="low" />
			<IconLink aria-label="High" href="#" icon="add" prominence="high" />
		</Grid>
	);
}

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<IconLinkScene />, { appearance });
		await captureVisualAppearance(locator, 'icon-link/kitchen-sink', appearance);
	}
});
