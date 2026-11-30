import { Button } from '@luke-ui/react/button';
import { LoadingSkeleton } from '@luke-ui/react/loading-skeleton';
import { TextInputField } from '@luke-ui/react/text-input-field';
import type { CSSProperties } from 'react';
import { afterEach, test } from 'vite-plus/test';
import { emulateReducedMotion } from '../test-utils/emulate-media.js';
import { render } from '../test-utils/render.js';
import { captureVisual, Stack } from '../test-utils/visual.js';

function LoadingSkeletonScene() {
	return (
		<Stack align="flex-start">
			<LoadingSkeleton>Loading placeholder text</LoadingSkeleton>
			<div style={{ maxInlineSize: '16rem' } satisfies CSSProperties}>
				<LoadingSkeleton>
					A short paragraph of placeholder copy that wraps across two lines.
				</LoadingSkeleton>
			</div>
			<LoadingSkeleton>
				<Button>Submit</Button>
			</LoadingSkeleton>
			<LoadingSkeleton radius="control">
				<TextInputField label="Email" name="email" placeholder="Email address" />
			</LoadingSkeleton>
			<LoadingSkeleton isLoading={false}>
				<Button>Submit</Button>
			</LoadingSkeleton>
		</Stack>
	);
}

afterEach(async () => {
	await emulateReducedMotion(false);
});

test('text and component placeholders', { tags: ['visual'] }, async () => {
	const { locator } = render(<LoadingSkeletonScene />);

	await captureVisual(locator, 'loading-skeleton/placeholders');
});
