import { Field } from '@luke-ui/react/primitives/field';
import {
	TextInput,
	TextInputControl,
	TextInputPrefix,
	TextInputRoot,
	TextInputSuffix,
} from '@luke-ui/react/primitives/text-input';

export function AmountInput() {
	return (
		<TextInputRoot name="amount">
			<Field label="Amount">
				<TextInputControl>
					<TextInputPrefix>$</TextInputPrefix>
					<TextInput inputMode="decimal" />
					<TextInputSuffix>USD</TextInputSuffix>
				</TextInputControl>
			</Field>
		</TextInputRoot>
	);
}
