import { InlineLabelText } from '@luke-ui/react/primitives/field';

export function TermsCheckbox() {
	return (
		<label>
			<input required type="checkbox" />
			<InlineLabelText isRequired>Accept the terms</InlineLabelText>
		</label>
	);
}
