import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Form } from '@luke-ui/react/form';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { RadioField, RadioGroup } from '@luke-ui/react/radio-group';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useId, useState } from 'react';
import type { SubmitEvent } from 'react';

const timeZones = [
	{ id: 'Australia/Perth', label: 'Perth' },
	{ id: 'Australia/Adelaide', label: 'Adelaide' },
	{ id: 'Australia/Brisbane', label: 'Brisbane' },
	{ id: 'Australia/Sydney', label: 'Sydney' },
];

export default () => {
	const headingId = useId();
	const [savedAt, setSavedAt] = useState<string | null>(null);

	// Runs only when every field is valid. The fields show their own errors.
	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		// Send `new FormData(event.currentTarget)` to your server here.
		setSavedAt(new Date().toLocaleTimeString());
	}

	// Every field calls this, so the confirmation never sits beside unsaved changes.
	function clearSaved() {
		setSavedAt(null);
	}

	return (
		<Form aria-labelledby={headingId} necessityIndicator="required-label" onSubmit={handleSubmit}>
			<Stack gap="space.32" marginInline="auto" style={{ maxInlineSize: '40rem' }}>
				<Stack gap="space.16">
					<Heading id={headingId} level={2}>
						Profile settings
					</Heading>
					<Text color="secondary" elementType="p">
						Your name and job title appear beside your comments.
					</Text>
				</Stack>
				<Stack gap="space.24">
					{/* One column on a phone, two once the page is 640px wide. */}
					<Grid columns={{ initial: 1, bp640: 2 }} gap="space.24">
						<TextInputField
							autoComplete="name"
							defaultValue="Mark S."
							isRequired
							label="Display name"
							name="displayName"
							onChange={clearSaved}
						/>
						<TextInputField
							autoComplete="organization-title"
							defaultValue="Department chief"
							label="Job title"
							name="jobTitle"
							onChange={clearSaved}
						/>
						<TextInputField
							autoComplete="email"
							defaultValue="mark.s@lumon.example"
							description="For sign-in links."
							isRequired
							label="Email address"
							name="email"
							onChange={clearSaved}
							type="email"
						/>
						<SelectField
							defaultValue="Australia/Brisbane"
							description="Sets the times you see."
							items={timeZones}
							label="Time zone"
							name="timeZone"
							onChange={clearSaved}
						>
							{(item) => <SelectItem>{item.label}</SelectItem>}
						</SelectField>
					</Grid>
					<RadioGroup
						defaultValue="department"
						label="Who can see your profile"
						name="visibility"
						onChange={clearSaved}
					>
						<RadioField label="Everyone on the severed floor" value="floor" />
						<RadioField label="Macrodata Refinement" value="department" />
						<RadioField label="Only you" value="private" />
					</RadioGroup>
				</Stack>
				<Cluster gap="space.16">
					<Button prominence="high" type="submit">
						Save changes
					</Button>
					<Text color="secondary" role="status">
						{savedAt ? `Saved at ${savedAt}` : null}
					</Text>
				</Cluster>
			</Stack>
		</Form>
	);
};
