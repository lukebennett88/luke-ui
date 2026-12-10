import { AlertDialog, DialogTrigger } from '@luke-ui/react/alert-dialog';
import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { CheckboxGroup } from '@luke-ui/react/checkbox-group';
import { Code } from '@luke-ui/react/code';
import { ComboboxField, ComboboxItem } from '@luke-ui/react/combobox-field';
import { Heading, HeadingLevels } from '@luke-ui/react/heading';
import { Kbd } from '@luke-ui/react/kbd';
import { RadioField, RadioGroup } from '@luke-ui/react/radio-group';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { SwitchField } from '@luke-ui/react/switch-field';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useTransition } from 'react';
import type { SubmitEvent } from 'react';
import { ThemeControls } from '../appearance/theme-controls.js';
import { DocsLink } from './docs-link.js';
import * as styles from './home-specimen.css.js';
import { useSearchShortcutModifier } from './search.js';

const LANGUAGES = [
	{ id: 'english', label: 'English' },
	{ id: 'french', label: 'French' },
	{ id: 'german', label: 'German' },
	{ id: 'japanese', label: 'Japanese' },
];

const TIME_ZONES = [
	{ id: 'utc', label: 'UTC' },
	{ id: 'australia-sydney', label: 'Australia/Sydney' },
	{ id: 'asia-singapore', label: 'Asia/Singapore' },
	{ id: 'europe-berlin', label: 'Europe/Berlin' },
	{ id: 'america-new-york', label: 'America/New_York' },
];

/**
 * A settings screen composed from real Luke UI components, with the theme and colour mode controls
 * above it. Choosing a theme restyles the whole site, so the sheet and the page around it change
 * together.
 */
export function HomeSpecimen() {
	return (
		<HeadingLevels>
			<section aria-labelledby="specimen-heading" className={styles.section}>
				<div className={styles.intro}>
					<div className={styles.introCopy}>
						<Heading id="specimen-heading" typography="heading2">
							A settings form in any theme
						</Heading>
						<Text color="secondary" elementType="p" style={{ textWrap: 'pretty' }}>
							Every control on this form comes from <Code>@luke-ui/react</Code>. Change the theme or
							colour mode and the form restyles with the rest of the page.
						</Text>
					</div>
					<ThemeControls className={styles.controls} layout="inline" />
				</div>
				<Sheet />
			</section>
		</HeadingLevels>
	);
}

function Sheet() {
	const [isPending, startTransition] = useTransition();
	const modifier = useSearchShortcutModifier();

	// `onSubmit` rather than a form Action, so React never resets the fields after saving.
	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		startTransition(async () => {
			await delay(1000);
		});
	}

	return (
		<Box
			backgroundColor="surface.raised"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			className={styles.sheet}
		>
			<form className={styles.form} onSubmit={handleSubmit}>
				<HeadingLevels>
					<div className={styles.columns}>
						<Stack className={styles.column} gap="space.24">
							<Stack gap="space.8">
								<Heading typography="heading4">General</Heading>
								<Text color="secondary" elementType="p" typography="label">
									Contact and regional settings.
								</Text>
							</Stack>
							<TextInputField
								description="Use the address you check most often."
								label="Email address"
								name="emailAddress"
								placeholder="you@example.com"
								type="email"
							/>
							<SelectField
								defaultValue="english"
								items={LANGUAGES}
								label="Language"
								name="language"
								placeholder="Choose a language"
							>
								{(item) => <SelectItem>{item.label}</SelectItem>}
							</SelectField>
							<ComboboxField
								defaultItems={TIME_ZONES}
								defaultValue="utc"
								label="Time zone"
								name="timeZone"
								placeholder="Choose a time zone"
							>
								{(item) => <ComboboxItem>{item.label}</ComboboxItem>}
							</ComboboxField>
							<SwitchField
								description="Show times as 13:00, not 1:00 pm."
								label="24-hour clock"
								name="clock24Hour"
							/>
						</Stack>
						<Stack className={styles.column} gap="space.24">
							<Stack gap="space.8">
								<Heading typography="heading4">Notifications</Heading>
								<Text color="secondary" elementType="p" typography="label">
									Choose what reaches you, and how often.
								</Text>
							</Stack>
							<CheckboxGroup
								defaultValue={['productUpdates', 'securityAlerts']}
								label="Email notifications"
								name="notifications"
							>
								<CheckboxField label="Product updates" value="productUpdates" />
								<CheckboxField label="Security alerts" value="securityAlerts" />
								<CheckboxField label="Tips and tutorials" value="tips" />
							</CheckboxGroup>
							<RadioGroup defaultValue="daily" label="Frequency" name="frequency">
								<RadioField label="Instantly" value="instant" />
								<RadioField label="Daily digest" value="daily" />
								<RadioField label="Weekly summary" value="weekly" />
							</RadioGroup>
							<Text color="secondary" elementType="p" typography="label">
								Search these docs with <Kbd>{modifier ?? '⌘'}K</Kbd>, or{' '}
								<DocsLink to="/playground">open the playground</DocsLink> to edit a component
								example.
							</Text>
						</Stack>
					</div>
				</HeadingLevels>
				<div className={styles.footer}>
					<div className={styles.footerActions}>
						<Button isPending={isPending} prominence="high" type="submit">
							Save changes
						</Button>
						<Button prominence="standard" type="reset">
							Discard changes
						</Button>
					</div>
					<DialogTrigger>
						<Button prominence="low" tone="danger">
							Reset to defaults
						</Button>
						<AlertDialog
							confirmAction={({ close }) => close()}
							confirmLabel="Reset"
							description="Every setting on this form returns to its default. This cannot be undone."
							title="Reset to defaults?"
						/>
					</DialogTrigger>
				</div>
			</form>
		</Box>
	);
}

/** Stands in for a real submission's latency. */
async function delay(ms: number) {
	await new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}
