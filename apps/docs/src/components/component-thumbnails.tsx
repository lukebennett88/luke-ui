import { AspectRatio } from '@luke-ui/react/aspect-ratio';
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
import { Quote } from '@luke-ui/react/quote';
import { RadioField, RadioGroup } from '@luke-ui/react/radio-group';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { Strong } from '@luke-ui/react/strong';
import { SwitchField } from '@luke-ui/react/switch-field';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { vars } from '@luke-ui/react/theme';
import type { CSSProperties, ReactNode } from 'react';

/**
 * Hand-built miniatures for the components index. Each is a real Luke UI component at its own
 * size, composed to read at a glance in a small tile. They render inert and hidden from assistive
 * technology, because the card around them is the single link and names the component.
 */

const FIELD_WIDTH = '11rem';

const surfaceStyle = {
	backgroundColor: vars.color.background.surface.raised,
	border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	borderRadius: vars.radius.surface,
	boxShadow: vars.shadow.floating,
} as const satisfies CSSProperties;

const outlineStyle = {
	backgroundColor: vars.color.background.surface.base,
	border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	borderRadius: vars.radius.detail,
} as const satisfies CSSProperties;

function Block({ children, style }: { children?: ReactNode; style?: CSSProperties }) {
	return <div style={{ ...outlineStyle, blockSize: '1.75rem', ...style }}>{children}</div>;
}

const fruits = [{ id: 'apple', label: 'Apple' }];
const themes = [{ id: 'system', label: 'System' }];

const ButtonSpecimen = (
	<Cluster gap="space.8" justifyContent="center">
		<Button>Cancel</Button>
		<Button prominence="high">Save</Button>
	</Cluster>
);

const CheckboxSpecimen = (
	<Stack gap="space.8">
		<CheckboxField defaultSelected label="Email me" />
		<CheckboxField label="Text me" />
	</Stack>
);

const RadioSpecimen = (
	<RadioGroup aria-label="Plan" defaultValue="b">
		<RadioField label="Monthly" value="a" />
		<RadioField label="Yearly" value="b" />
	</RadioGroup>
);

const TextInputSpecimen = (
	<div style={{ inlineSize: FIELD_WIDTH }}>
		<TextInputField defaultValue="Luke" label="Name" name="name" />
	</div>
);

const SelectSpecimen = (
	<div style={{ inlineSize: FIELD_WIDTH }}>
		<SelectField defaultValue="system" items={themes} label="Theme" name="theme">
			{(item) => <SelectItem>{item.label}</SelectItem>}
		</SelectField>
	</div>
);

const ComboboxSpecimen = (
	<div style={{ inlineSize: FIELD_WIDTH }}>
		<ComboboxField defaultItems={fruits} defaultValue="apple" label="Fruit" name="fruit">
			{(item) => <ComboboxItem>{item.label}</ComboboxItem>}
		</ComboboxField>
	</div>
);

const SwitchSpecimen = (
	<Stack gap="space.12">
		<SwitchField defaultSelected label="Wi-Fi" />
		<SwitchField label="Bluetooth" />
	</Stack>
);

const DialogSpecimen = (
	<div
		style={{
			...surfaceStyle,
			display: 'grid',
			gap: '0.75rem',
			padding: '1rem',
			inlineSize: '12.5rem',
		}}
	>
		<Heading level={4} typography="label">
			Delete item?
		</Heading>
		<Text color="secondary" typography="caption">
			This cannot be undone.
		</Text>
		<Cluster gap="space.8" justifyContent="flex-end">
			<Button prominence="low" size="small">
				Cancel
			</Button>
			<Button size="small" tone="danger">
				Delete
			</Button>
		</Cluster>
	</div>
);

const thumbnails: Record<string, ReactNode> = {
	'actions/button': ButtonSpecimen,
	'actions/icon-button': (
		<Cluster gap="space.8">
			<IconButton aria-label="Add" icon="add" tone="neutral" />
			<IconButton aria-label="Edit" icon="edit" prominence="high" tone="neutral" />
			<IconButton aria-label="Delete" icon="delete" tone="danger" />
		</Cluster>
	),
	'actions/icon-link': (
		<Cluster gap="space.8">
			<IconLink aria-label="Search" href="#" icon="search" />
			<IconLink aria-label="Docs" href="#" icon="bookOpen" prominence="high" />
			<IconLink aria-label="Next" href="#" icon="arrowRight" />
		</Cluster>
	),
	'actions/link': (
		<Stack alignItems="center" gap="space.12">
			<Text>
				Read the <Link href="#">guide</Link>
			</Text>
			<Link appearance="button" href="#" prominence="high" size="small">
				Get started
			</Link>
		</Stack>
	),
	'feedback/loading-skeleton': (
		<Stack gap="space.8" style={{ inlineSize: FIELD_WIDTH }}>
			<Text>
				<LoadingSkeleton>This line is still loading</LoadingSkeleton>
			</Text>
			<Text>
				<LoadingSkeleton>A second, shorter line</LoadingSkeleton>
			</Text>
		</Stack>
	),
	'feedback/loading-spinner': <LoadingSpinner aria-label="Loading" size="large" />,
	'forms/checkbox-field': CheckboxSpecimen,
	'forms/checkbox-group': (
		<CheckboxGroup aria-label="Days" defaultValue={['mon']}>
			<CheckboxField label="Monday" value="mon" />
			<CheckboxField label="Tuesday" value="tue" />
		</CheckboxGroup>
	),
	'forms/combobox-field': ComboboxSpecimen,
	'forms/form': (
		<Stack gap="space.12" style={{ inlineSize: FIELD_WIDTH }}>
			<TextInputField label="Email" name="email" />
			<Button prominence="high" size="small">
				Save
			</Button>
		</Stack>
	),
	'forms/radio-group': RadioSpecimen,
	'forms/select-field': SelectSpecimen,
	'forms/switch-field': SwitchSpecimen,
	'forms/text-input-field': TextInputSpecimen,
	'layout/aspect-ratio': (
		<div style={{ inlineSize: '9rem' }}>
			<AspectRatio ratio="16 / 9">
				<div
					style={{
						...outlineStyle,
						alignItems: 'center',
						blockSize: '100%',
						display: 'flex',
						inlineSize: '100%',
						justifyContent: 'center',
					}}
				>
					<Text color="secondary" typography="caption">
						16 / 9
					</Text>
				</div>
			</AspectRatio>
		</div>
	),
	'layout/bleed': (
		<div
			style={{
				...outlineStyle,
				display: 'grid',
				gap: '0.5rem',
				inlineSize: '11rem',
				padding: '0.75rem',
			}}
		>
			<Block />
			<div style={{ marginInline: '-0.75rem' }}>
				<Block style={{ borderRadius: 0, borderInline: 0 }} />
			</div>
		</div>
	),
	'layout/box': (
		<Box display="flex" gap="space.8">
			<Block style={{ inlineSize: '3rem' }} />
			<Block style={{ inlineSize: '3rem' }} />
			<Block style={{ inlineSize: '3rem' }} />
		</Box>
	),
	'layout/cluster': (
		<Cluster gap="space.8" justifyContent="center" style={{ inlineSize: '10rem' }}>
			{[2.5, 3.5, 2, 4, 2.5].map((width, index) => (
				<Block key={index} style={{ inlineSize: `${width}rem` }} />
			))}
		</Cluster>
	),
	'layout/container': (
		<div
			style={{
				...outlineStyle,
				alignItems: 'center',
				borderStyle: 'dashed',
				display: 'flex',
				inlineSize: '13rem',
				justifyContent: 'center',
				padding: '0.75rem',
			}}
		>
			<Block style={{ inlineSize: '8rem' }} />
		</div>
	),
	'layout/grid': (
		<Grid columns={2} gap="space.8" style={{ inlineSize: '9rem' }}>
			<Block />
			<Block />
			<Block />
			<Block />
		</Grid>
	),
	'layout/lockup': (
		<Lockup gap="space.8" style={{ inlineSize: '12rem' }}>
			<LockupRail>
				<Icon name="exclamationTriangle" />
			</LockupRail>
			<LockupBody>Saved, with one warning to check.</LockupBody>
		</Lockup>
	),
	'layout/scroll-fade': (
		<div
			style={{
				inlineSize: '11rem',
				maskImage: 'linear-gradient(to right, #000 55%, transparent)',
				overflow: 'hidden',
			}}
		>
			<Cluster flexWrap="nowrap" gap="space.8">
				{['One', 'Two', 'Three', 'Four'].map((item) => (
					<Block key={item} style={{ flex: 'none', paddingInline: '0.75rem' }}>
						<Text typography="caption">{item}</Text>
					</Block>
				))}
			</Cluster>
		</div>
	),
	'layout/stack': (
		<Stack gap="space.8" style={{ inlineSize: '8rem' }}>
			<Block />
			<Block />
			<Block />
		</Stack>
	),
	'layout/visually-hidden': (
		<Text>
			<span aria-hidden>★★★★☆</span>
		</Text>
	),
	'overlays/alert-dialog': DialogSpecimen,
	'overlays/dialog': (
		<div
			style={{
				...surfaceStyle,
				display: 'grid',
				gap: '0.75rem',
				inlineSize: '12.5rem',
				padding: '1rem',
			}}
		>
			<Heading level={4} typography="label">
				Edit profile
			</Heading>
			<Block style={{ blockSize: '1.5rem' }} />
			<Cluster justifyContent="flex-end">
				<Button prominence="high" size="small">
					Done
				</Button>
			</Cluster>
		</div>
	),
	'primitives/button': ButtonSpecimen,
	'primitives/checkbox': CheckboxSpecimen,
	'primitives/combobox': ComboboxSpecimen,
	'primitives/dialog': DialogSpecimen,
	'primitives/field': TextInputSpecimen,
	'primitives/radio': RadioSpecimen,
	'primitives/select': SelectSpecimen,
	'primitives/switch': SwitchSpecimen,
	'primitives/text-input': TextInputSpecimen,
	'typography/blockquote': (
		<div style={{ inlineSize: '11rem' }}>
			<Blockquote>A passage from another source, set apart.</Blockquote>
		</div>
	),
	'typography/code': (
		<Text>
			Run <Code>pnpm install</Code>
		</Text>
	),
	'typography/em': (
		<Text typography="lead">
			Read it <Em>twice</Em>.
		</Text>
	),
	'typography/emoji': (
		<Text typography="lead">
			Done <Emoji emoji="✅" label="Complete" />
		</Text>
	),
	'typography/heading': (
		<Stack gap="space.8">
			<Heading level={2}>Heading</Heading>
			<Text color="secondary">Supporting copy</Text>
		</Stack>
	),
	'typography/kbd': (
		<Text typography="lead">
			<Kbd>⌘</Kbd> <Kbd>K</Kbd>
		</Text>
	),
	'typography/numeral': <Numeral value={12_345.67} />,
	'typography/prose': (
		<Stack gap="space.8" style={{ inlineSize: '10rem' }}>
			<Heading level={4} typography="label">
				Why structure matters
			</Heading>
			<Block
				style={{ blockSize: '0.5rem', border: 0, backgroundColor: vars.color.background.skeleton }}
			/>
			<Block
				style={{
					blockSize: '0.5rem',
					border: 0,
					backgroundColor: vars.color.background.skeleton,
					inlineSize: '70%',
				}}
			/>
		</Stack>
	),
	'typography/quote': (
		<Text>
			A <Quote>short phrase</Quote> inline.
		</Text>
	),
	'typography/strong': (
		<Text typography="lead">
			Mind the <Strong>gap</Strong>.
		</Text>
	),
	'typography/text': (
		<Stack alignItems="center" gap="space.4">
			<Text typography="lead">Lead text</Text>
			<Text>Body text</Text>
			<Text color="secondary" typography="caption">
				Caption text
			</Text>
		</Stack>
	),
	'visuals/icon': (
		<Cluster gap="space.12">
			<Icon name="search" size="large" />
			<Icon name="bookOpen" size="large" />
			<Icon name="checkCircle" size="large" />
		</Cluster>
	),
};

/** The miniature for a component guide URL such as `/components/actions/button`, if one exists. */
export function thumbnailFor(url: string): ReactNode {
	const [, category, slug] = url.replace(/^\/components\//, '/').split('/');
	return category && slug ? (thumbnails[`${category}/${slug}`] ?? null) : null;
}
