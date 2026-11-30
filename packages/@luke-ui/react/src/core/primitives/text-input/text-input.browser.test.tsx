import { Button } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { FieldError, FieldLabel } from '@luke-ui/react/primitives/field';
import {
	TextInput,
	TextInputControl,
	TextInputPrefix,
	TextInputRoot,
	TextInputSuffix,
} from '@luke-ui/react/primitives/text-input';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../../test-utils/render.js';
import { captureVisualAppearance, Stack } from '../../test-utils/visual.js';

function TextInputScene() {
	return (
		<Stack>
			<TextInput aria-label="Standalone" defaultValue="Standalone" />
			<TextInput aria-invalid aria-label="Standalone invalid" defaultValue="Invalid" />
			<TextInput aria-label="Standalone small" defaultValue="Small" size="small" />
			<TextInput aria-label="Standalone disabled" defaultValue="Unavailable" disabled />
			<TextInput aria-label="Standalone read-only" defaultValue="Read only" readOnly />
			<TextInputRoot defaultValue="nope" isInvalid name="inside-root">
				<FieldLabel>Inside a root</FieldLabel>
				<TextInput />
				<FieldError>Enter a valid value.</FieldError>
			</TextInputRoot>
			<TextInputControl>
				<TextInputPrefix>$</TextInputPrefix>
				<TextInput aria-label="Amount" defaultValue="1250.00" inputMode="decimal" />
				<TextInputSuffix>USD</TextInputSuffix>
			</TextInputControl>
			<TextInputControl>
				<TextInput aria-label="Workspace" defaultValue="acme" />
				<TextInputSuffix>.luke-ui.dev</TextInputSuffix>
			</TextInputControl>
			<TextInputControl>
				<TextInputPrefix>
					<Icon name="search" />
				</TextInputPrefix>
				<TextInput aria-label="Search control" defaultValue="invoices" />
				<TextInputSuffix>
					<Button size="small">Clear</Button>
				</TextInputSuffix>
			</TextInputControl>
			<TextInputControl size="small">
				<TextInputPrefix>$</TextInputPrefix>
				<TextInput aria-invalid aria-label="Refund" defaultValue="-1" inputMode="decimal" />
				<TextInputSuffix>USD</TextInputSuffix>
			</TextInputControl>
		</Stack>
	);
}

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<TextInputScene />, { appearance });
		await captureVisualAppearance(locator, 'text-input/kitchen-sink', appearance);
	}
});
