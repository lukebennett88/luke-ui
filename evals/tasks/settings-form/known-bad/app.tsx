import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Form } from '@luke-ui/react/form';
import { Heading } from '@luke-ui/react/heading';
import {
	SwitchControl,
	SwitchLabel,
	SwitchRoot,
	SwitchThumb,
} from '@luke-ui/react/primitives/switch';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useRef, useState } from 'react';
import { saveSettings } from './save-settings';
import type { SaveResult } from './save-settings';

export function App() {
	const [displayName, setDisplayName] = useState('');
	const [contactEmail, setContactEmail] = useState('');
	const [weeklyDigest, setWeeklyDigest] = useState(false);
	const [result, setResult] = useState<SaveResult>();
	const [isPending, setIsPending] = useState(false);
	const displayNameRef = useRef<HTMLDivElement>(null);
	const contactEmailRef = useRef<HTMLDivElement>(null);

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
						<TextInputField
							errorMessage={errorFor('displayName')}
							ref={displayNameRef}
							isRequired
							label="Display name"
							onChange={(value) => {
								setDisplayName(value);
								setResult(undefined);
							}}
							value={displayName}
						/>
						<TextInputField
							errorMessage={errorFor('contactEmail')}
							ref={contactEmailRef}
							isRequired
							label="Contact email"
							onChange={(value) => {
								setContactEmail(value);
								setResult(undefined);
							}}
							value={contactEmail}
						/>
						<SwitchRoot
							aria-label="Weekly digest"
							isSelected={weeklyDigest}
							onChange={setWeeklyDigest}
						>
							<Box alignItems="center" display="flex" gap="space.12">
								<Stack flexGrow="1" gap="space.4">
									<Text slot={null}>Weekly digest</Text>
									<Text slot={null}>A summary of project activity every Monday.</Text>
								</Stack>
								<SwitchLabel>
									<SwitchControl>
										<SwitchThumb />
									</SwitchControl>
								</SwitchLabel>
							</Box>
						</SwitchRoot>
						<Box>
							<Button isPending={isPending} type="submit">
								Save changes
							</Button>
						</Box>
					</Stack>
				</Form>
				<Text elementType="p" role="status">
					{result?.ok ? 'Settings saved.' : null}
				</Text>
			</Stack>
		</Box>
	);
}
