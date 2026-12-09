import { AspectRatio } from '@luke-ui/react/aspect-ratio';
import { Bleed } from '@luke-ui/react/bleed';
import { Blockquote } from '@luke-ui/react/blockquote';
import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { CheckboxGroup } from '@luke-ui/react/checkbox-group';
import { Cluster } from '@luke-ui/react/cluster';
import { Code } from '@luke-ui/react/code';
import { ComboboxField, ComboboxItem } from '@luke-ui/react/combobox-field';
import { Em } from '@luke-ui/react/em';
import { Emoji } from '@luke-ui/react/emoji';
import { Form } from '@luke-ui/react/form';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { IconButton } from '@luke-ui/react/icon-button';
import { IconLink } from '@luke-ui/react/icon-link';
import { Kbd } from '@luke-ui/react/kbd';
import { Link } from '@luke-ui/react/link';
import { LoadingSkeleton } from '@luke-ui/react/loading-skeleton';
import { LoadingSpinner } from '@luke-ui/react/loading-spinner';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Numeral } from '@luke-ui/react/numeral';
import { Button as ButtonPrimitive } from '@luke-ui/react/primitives/button';
import {
	CheckboxControl,
	CheckboxIndicator,
	CheckboxLabel,
	CheckboxRoot,
} from '@luke-ui/react/primitives/checkbox';
import {
	ComboboxControl,
	ComboboxInput,
	ComboboxRoot,
	ComboboxTrigger,
} from '@luke-ui/react/primitives/combobox';
import { DialogActions, DialogContent, DialogHeader } from '@luke-ui/react/primitives/dialog';
import { Field, InlineField } from '@luke-ui/react/primitives/field';
import {
	RadioControl,
	RadioGroupRoot,
	RadioIndicator,
	RadioLabel,
	RadioRoot,
} from '@luke-ui/react/primitives/radio';
import {
	SelectIndicator,
	SelectItem as SelectPrimitiveItem,
	SelectListBox,
	SelectPopover,
	SelectRoot,
	SelectTrigger,
	SelectValue,
} from '@luke-ui/react/primitives/select';
import {
	SwitchControl,
	SwitchLabel,
	SwitchRoot,
	SwitchThumb,
} from '@luke-ui/react/primitives/switch';
import {
	TextInput,
	TextInputControl,
	TextInputPrefix,
	TextInputRoot,
	TextInputSuffix,
} from '@luke-ui/react/primitives/text-input';
import { Prose } from '@luke-ui/react/prose';
import { Quote } from '@luke-ui/react/quote';
import { RadioField, RadioGroup } from '@luke-ui/react/radio-group';
import { ScrollFade } from '@luke-ui/react/scroll-fade';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { Strong } from '@luke-ui/react/strong';
import { SwitchField } from '@luke-ui/react/switch-field';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import type { ReactNode } from 'react';
import * as styles from './component-thumbnails.css.js';

/**
 * Hand-built miniatures for the components index. Each is the real Luke UI component its card
 * names, at its own default size and with its own built-in spacing, so a card shows one field for a
 * field and a short group for a group. They render inert and hidden from assistive technology,
 * because the card around them is the single link and names the component.
 *
 * The dialog cards are the one exception to "default size": a real dialog is 28rem wide, so they
 * render the real dialog parts inline and scale them down as a unit.
 *
 * The narrowest card stage (a three-column grid at a 1024px viewport) leaves 11.5rem of inline
 * space, so every specimen that fills a column shares one width and fits inside it.
 */

/** One shared width for field-like and layout specimens, so their edges line up across cards. */
const COLUMN_WIDTH = '11rem';

/** Fixes a specimen to the shared column. Only `style` can set a one-off fixed `rem` width. */
function Column({ children }: { children: ReactNode }) {
	return <Box style={{ inlineSize: COLUMN_WIDTH }}>{children}</Box>;
}

/** A placeholder item for the layout specimens, drawn with the same props on every card. */
function Tile({ inlineSize }: { inlineSize?: string }) {
	return (
		<Box
			backgroundColor="surface.base"
			borderColor="decorative"
			borderRadius="detail"
			borderStyle="solid"
			borderWidth="thin"
			flexShrink="0"
			paddingBlock="space.12"
			style={inlineSize ? { inlineSize } : undefined}
		/>
	);
}

/**
 * A real dialog, drawn inline at its true size and shrunk as a unit. `DialogSurface` needs a
 * `DialogOverlay`, which portals to `<body>` and traps focus, so the surface is a Box with the same
 * fill, border, radius, and shadow tokens as the dialog recipe. `DialogContent` and the parts inside
 * it are the real ones. `DialogContent` takes its padding from a variable the surface sets, so the
 * surface carries the padding instead.
 */
function DialogSpecimen({ children, role }: { children: ReactNode; role?: 'alertdialog' }) {
	return (
		<Box className={styles.dialogSpecimen}>
			<Box
				backgroundColor="surface.raised"
				borderColor="decorative"
				borderRadius="overlay"
				borderStyle="solid"
				borderWidth="thin"
				boxShadow="overlay"
				className={styles.dialogSpecimenSurface}
				padding="space.24"
			>
				<DialogContent role={role}>
					<Stack gap="space.24">{children}</Stack>
				</DialogContent>
			</Box>
		</Box>
	);
}

const fruits = [{ id: 'apple', label: 'Apple' }];
const themes = [{ id: 'system', label: 'System' }];

const thumbnails: Record<string, ReactNode> = {
	'actions/button': <Button prominence="high">Save</Button>,
	'actions/icon-button': <IconButton aria-label="Edit" icon="edit" />,
	'actions/icon-link': <IconLink aria-label="Docs" href="#" icon="bookOpen" />,
	'actions/link': <Link href="#">Read the guide</Link>,
	'feedback/loading-skeleton': (
		<Column>
			<Text>
				<LoadingSkeleton>Loading your inbox</LoadingSkeleton>
			</Text>
		</Column>
	),
	'feedback/loading-spinner': <LoadingSpinner aria-label="Loading" size="large" />,
	'forms/checkbox-field': (
		<Column>
			<CheckboxField defaultSelected label="Email me" />
		</Column>
	),
	'forms/checkbox-group': (
		<Column>
			<CheckboxGroup defaultValue={['email']} label="Notify me by">
				<CheckboxField label="Email" value="email" />
				<CheckboxField label="SMS" value="sms" />
			</CheckboxGroup>
		</Column>
	),
	'forms/combobox-field': (
		<Column>
			<ComboboxField defaultItems={fruits} defaultValue="apple" label="Fruit" name="fruit">
				{(item) => <ComboboxItem>{item.label}</ComboboxItem>}
			</ComboboxField>
		</Column>
	),
	'forms/form': (
		<Column>
			<Form>
				<Stack gap="space.16">
					<TextInputField isRequired label="Email" name="email" />
					<Button prominence="high" type="submit">
						Subscribe
					</Button>
				</Stack>
			</Form>
		</Column>
	),
	'forms/radio-group': (
		<Column>
			<RadioGroup defaultValue="yearly" label="Billing">
				<RadioField label="Monthly" value="monthly" />
				<RadioField label="Yearly" value="yearly" />
			</RadioGroup>
		</Column>
	),
	'forms/select-field': (
		<Column>
			<SelectField defaultValue="system" items={themes} label="Theme" name="theme">
				{(item) => <SelectItem>{item.label}</SelectItem>}
			</SelectField>
		</Column>
	),
	'forms/switch-field': (
		<Column>
			<SwitchField defaultSelected label="Wi-Fi" />
		</Column>
	),
	'forms/text-input-field': (
		<Column>
			<TextInputField defaultValue="Jordan Lee" label="Name" name="name" />
		</Column>
	),
	'layout/aspect-ratio': (
		<Column>
			<AspectRatio ratio="16 / 9">
				<Box
					alignItems="center"
					backgroundColor="surface.base"
					blockSize="100%"
					borderColor="decorative"
					borderRadius="detail"
					borderStyle="solid"
					borderWidth="thin"
					display="flex"
					inlineSize="100%"
					justifyContent="center"
				>
					<Text color="secondary" typography="caption">
						16 / 9
					</Text>
				</Box>
			</AspectRatio>
		</Column>
	),
	'layout/bleed': (
		<Column>
			<Box
				backgroundColor="surface.base"
				borderColor="decorative"
				borderRadius="detail"
				borderStyle="solid"
				borderWidth="thin"
				padding="space.12"
			>
				<Stack gap="space.8">
					<Tile />
					<Bleed inline="space.12">
						<Box
							backgroundColor="surface.raised"
							borderBlockEndWidth="thin"
							borderBlockStartWidth="thin"
							borderColor="decorative"
							borderStyle="solid"
							paddingBlock="space.12"
						/>
					</Bleed>
				</Stack>
			</Box>
		</Column>
	),
	'layout/box': (
		<Column>
			<Box
				backgroundColor="surface.raised"
				borderColor="decorative"
				borderRadius="surface"
				borderStyle="solid"
				borderWidth="thin"
				boxShadow="raised"
				padding="space.16"
			>
				<Text>Padded content</Text>
			</Box>
		</Column>
	),
	'layout/cluster': (
		<Column>
			<Cluster gap="space.8">
				<Tile inlineSize="3rem" />
				<Tile inlineSize="4.5rem" />
				<Tile inlineSize="2.5rem" />
				<Tile inlineSize="4rem" />
				<Tile inlineSize="3rem" />
			</Cluster>
		</Column>
	),
	'layout/container': (
		<Column>
			<Box
				borderColor="decorative"
				borderStyle="dashed"
				borderWidth="thin"
				borderRadius="detail"
				padding="space.12"
			>
				<Tile />
			</Box>
		</Column>
	),
	'layout/grid': (
		<Column>
			<Grid columns={2} gap="space.8">
				<Tile />
				<Tile />
				<Tile />
				<Tile />
			</Grid>
		</Column>
	),
	'layout/lockup': (
		<Column>
			<Lockup gap="space.8">
				<LockupRail>
					<Icon name="checkCircle" />
				</LockupRail>
				<LockupBody>Changes saved</LockupBody>
			</Lockup>
		</Column>
	),
	'layout/scroll-fade': (
		<Column>
			<ScrollFade aria-label="Sections">
				<Cluster flexWrap="nowrap" gap="space.8">
					{['Overview', 'Usage', 'Props', 'Examples'].map((label) => (
						<Box flexShrink="0" key={label}>
							<Button>{label}</Button>
						</Box>
					))}
				</Cluster>
			</ScrollFade>
		</Column>
	),
	'layout/stack': (
		<Column>
			<Stack gap="space.8">
				<Tile />
				<Tile />
				<Tile />
			</Stack>
		</Column>
	),
	'layout/visually-hidden': (
		<Text>
			Total <VisuallyHidden>including GST </VisuallyHidden>
			<Strong>$24.00</Strong>
		</Text>
	),
	'overlays/alert-dialog': (
		<DialogSpecimen role="alertdialog">
			<DialogHeader description="This cannot be undone." title="Delete file?" />
			<DialogActions>
				<Button prominence="low" slot="close">
					Cancel
				</Button>
				<Button prominence="high" tone="danger">
					Delete file
				</Button>
			</DialogActions>
		</DialogSpecimen>
	),
	'overlays/dialog': (
		<DialogSpecimen>
			<DialogHeader description="Update your details." title="Edit profile" />
			<DialogActions>
				<Button prominence="low" slot="close">
					Cancel
				</Button>
				<Button prominence="high">Save</Button>
			</DialogActions>
		</DialogSpecimen>
	),
	'primitives/button': <ButtonPrimitive>Continue</ButtonPrimitive>,
	'primitives/checkbox': (
		<Column>
			<CheckboxRoot defaultSelected>
				<InlineField description="Only about your account.">
					<CheckboxLabel>
						<CheckboxControl>
							<CheckboxIndicator />
						</CheckboxControl>
						Email me
					</CheckboxLabel>
				</InlineField>
			</CheckboxRoot>
		</Column>
	),
	'primitives/combobox': (
		<Column>
			<ComboboxRoot aria-label="Fruit" defaultInputValue="Apple">
				<ComboboxControl>
					<ComboboxInput />
					<ComboboxTrigger aria-label="Show options">
						<Icon name="chevronDown" />
					</ComboboxTrigger>
				</ComboboxControl>
			</ComboboxRoot>
		</Column>
	),
	'primitives/dialog': (
		<DialogSpecimen>
			<DialogHeader description="Choose how updates arrive." showCloseButton title="Settings" />
			<DialogActions>
				<Button prominence="high" slot="close">
					Done
				</Button>
			</DialogActions>
		</DialogSpecimen>
	),
	'primitives/field': (
		<Column>
			<TextInputRoot name="email">
				<Field description="Use your work email." label="Email">
					<TextInput />
				</Field>
			</TextInputRoot>
		</Column>
	),
	'primitives/radio': (
		<Column>
			<RadioGroupRoot aria-label="Billing" defaultValue="monthly">
				<RadioRoot value="monthly">
					<RadioLabel>
						<RadioControl>
							<RadioIndicator />
						</RadioControl>
						Monthly
					</RadioLabel>
				</RadioRoot>
			</RadioGroupRoot>
		</Column>
	),
	'primitives/select': (
		<Column>
			<SelectRoot aria-label="Theme" defaultValue="system">
				<SelectTrigger>
					<SelectValue />
					<SelectIndicator />
				</SelectTrigger>
				<SelectPopover>
					<SelectListBox>
						<SelectPrimitiveItem id="system">System</SelectPrimitiveItem>
					</SelectListBox>
				</SelectPopover>
			</SelectRoot>
		</Column>
	),
	'primitives/switch': (
		<Column>
			<SwitchRoot defaultSelected>
				<InlineField description="Joins known networks.">
					<SwitchLabel>
						<SwitchControl>
							<SwitchThumb />
						</SwitchControl>
						Wi-Fi
					</SwitchLabel>
				</InlineField>
			</SwitchRoot>
		</Column>
	),
	'primitives/text-input': (
		<Column>
			<TextInputControl>
				<TextInputPrefix>$</TextInputPrefix>
				<TextInput aria-label="Amount" defaultValue="24.00" inputMode="decimal" />
				<TextInputSuffix>AUD</TextInputSuffix>
			</TextInputControl>
		</Column>
	),
	'typography/blockquote': <Blockquote>Less, but better.</Blockquote>,
	'typography/code': (
		<Text>
			Run <Code>pnpm dev</Code>
		</Text>
	),
	'typography/em': (
		<Text>
			Read it <Em>twice</Em>.
		</Text>
	),
	'typography/emoji': (
		<Text>
			Shipped <Emoji emoji="🚀" label="Rocket" />
		</Text>
	),
	'typography/heading': <Heading level={3}>Overview</Heading>,
	'typography/kbd': (
		<Text>
			Press <Kbd>⌘</Kbd> <Kbd>K</Kbd>
		</Text>
	),
	'typography/numeral': <Numeral value={12_345.67} />,
	'typography/prose': (
		<Column>
			<Prose>
				<h3>Contents</h3>
				<ul>
					<li>Overview</li>
					<li>Setup</li>
				</ul>
			</Prose>
		</Column>
	),
	'typography/quote': (
		<Text>
			She said <Quote>maybe</Quote>.
		</Text>
	),
	'typography/strong': (
		<Text>
			Mind the <Strong>gap</Strong>.
		</Text>
	),
	'typography/text': <Text>Body text</Text>,
	'visuals/icon': <Icon name="search" size="large" />,
};

/** The miniature for a component guide URL such as `/components/actions/button`, if one exists. */
export function thumbnailFor(url: string): ReactNode {
	const [, category, slug] = url.replace(/^\/components\//, '/').split('/');
	return category && slug ? (thumbnails[`${category}/${slug}`] ?? null) : null;
}
