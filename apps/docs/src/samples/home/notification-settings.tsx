import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { CheckboxGroup } from '@luke-ui/react/checkbox-group';

export default () => (
	<CheckboxGroup defaultValue={['mentions']} label="Email alerts">
		<CheckboxField label="Mentions" value="mentions" />
		<CheckboxField label="Weekly digest" value="digest" />
	</CheckboxGroup>
);
