import { AlertDialog, DialogTrigger } from '@luke-ui/react/alert-dialog';
import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { CheckboxGroup } from '@luke-ui/react/checkbox-group';
import { Code } from '@luke-ui/react/code';
import { ComboboxField, ComboboxItem } from '@luke-ui/react/combobox-field';
import { Heading, HeadingLevels } from '@luke-ui/react/heading';
import { IconButton } from '@luke-ui/react/icon-button';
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

const REGIONS = [
	{ id: 'sydney', label: 'Sydney' },
	{ id: 'singapore', label: 'Singapore' },
	{ id: 'frankfurt', label: 'Frankfurt' },
	{ id: 'virginia', label: 'Virginia' },
];

const BRANCHES = [
	{ id: 'main', label: 'main' },
	{ id: 'develop', label: 'develop' },
	{ id: 'release', label: 'release/1.0' },
];

/**
 * A sheet of real Luke UI components composed as one settings screen, with the theme and colour mode
 * controls above it. Choosing a theme restyles the whole site, so the sheet and the page around it
 * change identity together, which is the point of the section.
 */
export function HomeSpecimen() {
	return (
		<HeadingLevels>
			<section aria-labelledby="specimen-heading" className={styles.section}>
				<div className={styles.intro}>
					<div className={styles.introCopy}>
						<Heading id="specimen-heading" typography="heading2">
							Change the theme, not the code
						</Heading>
						<Text color="secondary" elementType="p" style={{ textWrap: 'pretty' }}>
							These are Luke UI components, composed on one screen. Switch between Tactile and
							Paper, and between light and dark, to see the identity change while the markup stays
							the same.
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
								<Heading typography="heading4">Deployment</Heading>
								<Text color="secondary" elementType="p" typography="label">
									Where this project builds and runs.
								</Text>
							</Stack>
							<TextInputField
								defaultValue="northwind-docs"
								description="Lowercase letters, numbers, and dashes."
								label="Project name"
								name="projectName"
							/>
							<SelectField
								defaultValue="sydney"
								items={REGIONS}
								label="Region"
								name="region"
								placeholder="Choose a region"
							>
								{(item) => <SelectItem>{item.label}</SelectItem>}
							</SelectField>
							<ComboboxField
								defaultItems={BRANCHES}
								defaultValue="main"
								label="Production branch"
								name="branch"
								placeholder="Choose a branch"
							>
								{(item) => <ComboboxItem>{item.label}</ComboboxItem>}
							</ComboboxField>
							<SwitchField
								defaultSelected
								description="Build every pull request on its own URL."
								label="Preview deployments"
								name="previews"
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
								defaultValue={['failed', 'comments']}
								label="Notify me about"
								name="events"
							>
								<CheckboxField label="Failed builds" value="failed" />
								<CheckboxField label="Successful builds" value="succeeded" />
								<CheckboxField label="Comments on pull requests" value="comments" />
							</CheckboxGroup>
							<RadioGroup defaultValue="daily" label="Delivery" name="delivery">
								<RadioField label="Instantly" value="instant" />
								<RadioField label="Daily digest" value="daily" />
								<RadioField label="Weekly summary" value="weekly" />
							</RadioGroup>
							<Text color="secondary" elementType="p" typography="label">
								Search these docs with <Kbd>{modifier ?? '⌘'}K</Kbd>. Every control here comes from{' '}
								<Code>@luke-ui/react</Code>, and you can{' '}
								<DocsLink to="/playground">edit it in the playground</DocsLink>.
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
							Reset
						</Button>
						<IconButton aria-label="Copy project link" icon="copy" prominence="low" />
					</div>
					<DialogTrigger>
						<Button prominence="low" tone="danger">
							Delete project
						</Button>
						<AlertDialog
							confirmAction={({ close }) => close()}
							confirmLabel="Delete project"
							description="This removes the project and its deployments. It cannot be undone."
							title="Delete this project?"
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
