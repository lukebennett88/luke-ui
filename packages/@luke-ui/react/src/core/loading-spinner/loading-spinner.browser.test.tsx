import { LoadingSpinner } from '@luke-ui/react/loading-spinner';
import type { CSSProperties } from 'react';
import { afterEach, test } from 'vite-plus/test';
import { emulateReducedMotion } from '../test-utils/emulate-media.js';
import { render } from '../test-utils/render.js';
import { captureVisual, Stack, variantValuesFor } from '../test-utils/visual.js';

afterEach(async () => {
	await emulateReducedMotion(false);
});

const rowStyle = {
	alignItems: 'center',
	display: 'flex',
	gap: '1rem',
} satisfies CSSProperties;

const sizes = variantValuesFor<typeof LoadingSpinner, 'size'>()(['small', 'medium', 'large']);

const colors = variantValuesFor<typeof LoadingSpinner, 'color'>()(['primary', 'info', 'danger']);

const fixedChildStyle = {
	blockSize: '2.5rem',
	inlineSize: '8rem',
} satisfies CSSProperties;

function LoadingSpinnerScene() {
	return (
		<Stack>
			<div style={rowStyle}>
				{sizes.map((size) => (
					<LoadingSpinner aria-label={`${size} spinner`} key={size} size={size} />
				))}
			</div>
			<div style={rowStyle}>
				{colors.map((color) => (
					<LoadingSpinner aria-label={`${color} spinner`} color={color} key={color} />
				))}
			</div>
			<div style={rowStyle}>
				<LoadingSpinner aria-label="loading fixed size button">
					<button style={fixedChildStyle} type="button">
						Save
					</button>
				</LoadingSpinner>
				<LoadingSpinner aria-label="loaded fixed size button" isLoading={false}>
					<button style={fixedChildStyle} type="button">
						Save
					</button>
				</LoadingSpinner>
			</div>
		</Stack>
	);
}

test('sizes and colors', { tags: ['visual'] }, async () => {
	const { locator } = render(<LoadingSpinnerScene />);

	await captureVisual(locator, 'loading-spinner/sizes-and-colors');
});
