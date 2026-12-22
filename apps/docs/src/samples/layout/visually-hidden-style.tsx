import { visuallyHiddenStyle } from '@luke-ui/react/visually-hidden';

export function TermsCheckbox() {
	return (
		<label>
			<input type="checkbox" />
			<span style={visuallyHiddenStyle}>Accept terms</span>
		</label>
	);
}
