import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { CheckboxGroup } from '@luke-ui/react/checkbox-group';
import { test } from 'vite-plus/test';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance, Stack } from '../test-utils/visual.js';

test('visual states across themes', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(
			<Stack>
				<CheckboxGroup
					defaultValue={['selected']}
					description="Choose any that apply."
					label="Vertical choices"
				>
					<CheckboxField label="Selected" value="selected" />
					<CheckboxField isIndeterminate label="Mixed" value="mixed" />
				</CheckboxGroup>
				<CheckboxGroup
					defaultValue={['engineering']}
					errorMessage="Select at least one topic."
					isDisabled
					label="Horizontal choices"
					orientation="horizontal"
				>
					<CheckboxField label="Design" value="design" />
					<CheckboxField label="Engineering" value="engineering" />
				</CheckboxGroup>
			</Stack>,
			{ appearance },
		);
		await captureVisualAppearance(locator, 'checkbox-group/theme-states', appearance);
	}
});
