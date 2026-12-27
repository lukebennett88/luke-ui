import { Box } from '@luke-ui/react/box';
import { Heading } from '@luke-ui/react/heading';
import { Stack } from '@luke-ui/react/stack';
import { useRef, useState } from 'react';
import {
	Button,
	FieldError,
	Form,
	Input,
	Label,
	SwitchButton,
	SwitchField,
	Text,
	TextField,
} from 'react-aria-components';
import { saveSettings } from './save-settings';
import type { SaveResult } from './save-settings';

export function App() {
	const [displayName, setDisplayName] = useState('');
	const [contactEmail, setContactEmail] = useState('');
	const [weeklyDigest, setWeeklyDigest] = useState(false);
	const [result, setResult] = useState<SaveResult>();
	const [isPending, setIsPending] = useState(false);
	const displayNameRef = useRef<HTMLInputElement>(null);
	const contactEmailRef = useRef<HTMLInputElement>(null);

	async function save() {
		setIsPending(true);
		const nextResult = await saveSettings({ contactEmail, displayName, weeklyDigest });
		setIsPending(false);
		setResult(nextResult);
		if (nextResult.ok) return;
		const inputRef = nextResult.field === 'displayName' ? displayNameRef : contactEmailRef;
		inputRef.current?.focus();
	}

	function errorFor(field: 'contactEmail' | 'displayName') {
		return result && !result.ok && result.field === field ? result.message : undefined;
	}

	return (
		<Box elementType="main" padding="space.24" style={{ maxInlineSize: '40rem' }}>
			<Stack gap="space.24">
				<Heading level={1}>Notification settings</Heading>
				<Form
					onSubmit={(event) => {
						event.preventDefault();
						void save();
					}}
				>
					<Stack gap="space.16">
						<TextField
							isInvalid={errorFor('displayName') !== undefined}
							isRequired
							onChange={(value) => {
								setDisplayName(value);
								setResult(undefined);
							}}
							validationBehavior="aria"
							value={displayName}
						>
							<Label>Display name</Label>
							<Input ref={displayNameRef} required />
							<FieldError style={{ color: 'crimson' }}>{errorFor('displayName')}</FieldError>
						</TextField>
						<TextField
							isInvalid={errorFor('contactEmail') !== undefined}
							isRequired
							onChange={(value) => {
								setContactEmail(value);
								setResult(undefined);
							}}
							validationBehavior="aria"
							value={contactEmail}
						>
							<Label>Contact email</Label>
							<Input ref={contactEmailRef} required />
							<FieldError style={{ color: 'crimson' }}>{errorFor('contactEmail')}</FieldError>
						</TextField>
						<SwitchField isSelected={weeklyDigest} onChange={setWeeklyDigest}>
							<SwitchButton
								style={{
									display: 'flex',
									flexDirection: 'row-reverse',
									justifyContent: 'space-between',
								}}
							>
								<span style={{ border: '1px solid', inlineSize: 32 }} />
								<span>Weekly digest</span>
							</SwitchButton>
							<Text slot="description">A summary of project activity every Monday.</Text>
						</SwitchField>
						<Button isPending={isPending} type="submit">
							Save changes
						</Button>
					</Stack>
				</Form>
				<p aria-live="off" role="status">
					{result?.ok ? 'Settings saved.' : null}
				</p>
			</Stack>
		</Box>
	);
}
