import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { CheckboxGroup } from '@luke-ui/react/checkbox-group';
import { Stack } from '@luke-ui/react/stack';

export function NotificationSettings() {
	return (
		<Stack alignItems="start" gap="space.24">
			<CheckboxGroup defaultValue={['alerts']} label="Emails">
				<CheckboxField label="Security alerts" value="alerts" />
				<CheckboxField label="Product updates" value="updates" />
				<CheckboxField label="Tips and tutorials" value="tips" />
			</CheckboxGroup>
			<Button prominence="high">Save changes</Button>
		</Stack>
	);
}
