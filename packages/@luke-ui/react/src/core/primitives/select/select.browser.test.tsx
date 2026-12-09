import { Field } from '@luke-ui/react/primitives/field';
import {
	SelectIndicator,
	SelectItem,
	SelectListBox,
	SelectPopover,
	SelectRoot,
	SelectTrigger,
	SelectValue,
} from '@luke-ui/react/primitives/select';
import type { SelectRootProps } from '@luke-ui/react/primitives/select';
import type { ReactNode } from 'react';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../../test-utils/render.js';
import { captureVisualAppearance, Stack } from '../../test-utils/visual.js';

type ExampleSelectProps = SelectRootProps & {
	description?: ReactNode;
	errorMessage?: ReactNode;
	label: string;
};

function ExampleSelect(props: ExampleSelectProps) {
	const { description, errorMessage, label, ...rootProps } = props;

	return (
		<SelectRoot {...rootProps}>
			<Field description={description} errorMessage={errorMessage} label={label}>
				<SelectTrigger>
					<SelectValue />
					<SelectIndicator />
				</SelectTrigger>
				<SelectPopover>
					<SelectListBox>
						<SelectItem id="one">Example one</SelectItem>
						<SelectItem id="two">Example two</SelectItem>
						<SelectItem id="three">Example three</SelectItem>
					</SelectListBox>
				</SelectPopover>
			</Field>
		</SelectRoot>
	);
}

function SelectScene() {
	return (
		<Stack>
			<ExampleSelect label="Resting" placeholder="Choose an option" />
			<ExampleSelect defaultValue="two" description="Example description" label="With a value" />
			<ExampleSelect
				defaultValue="two"
				errorMessage="Choose a different option."
				isInvalid
				label="Invalid"
			/>
			<ExampleSelect isInvalid label="Invalid, no message" placeholder="Choose an option" />
			<ExampleSelect defaultValue="two" isDisabled label="Disabled" />
			<ExampleSelect isDisabled label="Disabled empty" />
			<ExampleSelect defaultValue="two" label="Small" size="small" />
			<ExampleSelect
				defaultValue="two"
				errorMessage="Choose a different option."
				isInvalid
				label="Invalid small"
				size="small"
			/>
			<ExampleSelect isRequired label="Required" name="required" placeholder="Choose an option" />
		</Stack>
	);
}

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<SelectScene />, { appearance });
		await captureVisualAppearance(locator, 'select/kitchen-sink', appearance);
	}
});
