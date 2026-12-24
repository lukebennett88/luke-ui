import { FieldLabel } from '@luke-ui/react/primitives/field';
import { Stack } from '@luke-ui/react/stack';
import { useId } from 'react';
import { DateInput } from '../../samples/custom-components/date-input';

export default () => {
	const id = useId();

	return (
		<Stack gap="space.8">
			<FieldLabel htmlFor={id}>Start date</FieldLabel>
			<DateInput id={id} name="startDate" />
		</Stack>
	);
};
