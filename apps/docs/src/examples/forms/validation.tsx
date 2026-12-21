import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { Cluster } from '@luke-ui/react/cluster';
import { ComboboxField, ComboboxItem } from '@luke-ui/react/combobox-field';
import { Form } from '@luke-ui/react/form';
import { Stack } from '@luke-ui/react/stack';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { flushSync } from 'react-dom';

const countries = [
	{ id: 'australia', label: 'Australia' },
	{ id: 'canada', label: 'Canada' },
	{ id: 'new-zealand', label: 'New Zealand' },
	{ id: 'united-states', label: 'United States' },
];

type Errors = { country?: string; email?: string; terms?: string };

const FOCUSABLE_SELECTOR =
	'button:not(:disabled), input:not([type="hidden"]):not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])';

export default () => {
	const [errors, setErrors] = useState<Errors>({});

	function clearError(field: keyof Errors) {
		setErrors((current) => ({ ...current, [field]: undefined }));
	}

	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = event.currentTarget;
		const data = new FormData(form);
		const emailValue = data.get('emailAddress');
		const email = typeof emailValue === 'string' ? emailValue : '';

		// Render the errors before moving focus, so the first invalid control is marked.
		flushSync(() => {
			setErrors({
				country: data.get('country') ? undefined : 'Choose your work location.',
				email: email.includes('@') ? undefined : 'Enter a valid email address.',
				terms: data.get('terms') ? undefined : 'Accept the terms before you continue.',
			});
		});
		focusFirstInvalidField(form);
	}

	return (
		<Form onSubmit={handleSubmit} validationBehavior="aria">
			<Stack gap="space.16" style={{ maxInlineSize: '20rem' }}>
				<TextInputField
					autoComplete="email"
					errorMessage={errors.email}
					label="Email address"
					name="emailAddress"
					onChange={() => clearError('email')}
					placeholder="you@example.com"
				/>
				<ComboboxField
					defaultItems={countries}
					errorMessage={errors.country}
					label="Work location"
					name="country"
					onChange={() => clearError('country')}
					placeholder="Choose a country"
				>
					{(item) => <ComboboxItem>{item.label}</ComboboxItem>}
				</ComboboxField>
				<CheckboxField
					errorMessage={errors.terms}
					label="I accept the terms of service"
					name="terms"
					onChange={() => clearError('terms')}
				/>
				<Cluster>
					<Button type="submit">Create account</Button>
				</Cluster>
			</Stack>
		</Form>
	);
};

// React Aria marks each invalid field's root with `data-invalid`. On a touch device, a Combobox
// is a button that opens a tray, and a button cannot carry `aria-invalid`.
function focusFirstInvalidField(form: HTMLFormElement) {
	const invalid = form.querySelector('[data-invalid]');
	if (!invalid) return;
	const control = invalid.matches(FOCUSABLE_SELECTOR)
		? invalid
		: invalid.querySelector(FOCUSABLE_SELECTOR);
	if (control instanceof HTMLElement) control.focus();
}
