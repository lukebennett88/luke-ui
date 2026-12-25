import { FieldLabel } from '@luke-ui/react/primitives/field';
import { textInputRecipe } from '@luke-ui/react/primitives/text-input';
import { Stack } from '@luke-ui/react/stack';
import { useId } from 'react';

export default () => {
	const id = useId();

	return (
		<Stack gap="space.4">
			<FieldLabel htmlFor={id}>Start date</FieldLabel>
			<input className={textInputRecipe()} id={id} name="startDate" type="date" />
		</Stack>
	);
};
