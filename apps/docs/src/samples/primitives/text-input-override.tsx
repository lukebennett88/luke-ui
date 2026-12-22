import { Field } from '@luke-ui/react/primitives/field';
import { TextInput, TextInputRoot } from '@luke-ui/react/primitives/text-input';

export function EmailInput() {
	return (
		<TextInputRoot autoComplete="off">
			<Field label="Email">
				<TextInput autoComplete="email" />
			</Field>
		</TextInputRoot>
	);
}
