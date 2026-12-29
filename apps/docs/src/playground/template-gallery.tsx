import { Bleed } from '@luke-ui/react/bleed';
import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Grid, GridItem } from '@luke-ui/react/grid';
import { Icon } from '@luke-ui/react/icon';
import {
	DialogContent,
	DialogHeader,
	DialogOverlay,
	DialogSurface,
	DialogTrigger,
} from '@luke-ui/react/primitives/dialog';
import { ScrollFade } from '@luke-ui/react/scroll-fade';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { vars } from '@luke-ui/react/theme';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useState } from 'react';
import type { CSSProperties, Ref } from 'react';
import { Autocomplete } from 'react-aria-components/Autocomplete';
import { Header, ListBox, ListBoxItem, ListBoxSection } from 'react-aria-components/ListBox';
import { TextToggleButtonGroup } from '../components/icon-toggle-button-group.js';
import * as styles from './template-gallery.css.js';
import { TemplatePreview } from './template-preview.js';
import { scratchStarter, templates } from './templates.js';
import type { PlaygroundStarter, PlaygroundTemplate, TemplateCategory } from './templates.js';

type TemplateGalleryProps = {
	isDisabled: boolean;
	onLoad: (starter: PlaygroundStarter) => void;
	triggerRef: Ref<HTMLButtonElement>;
};

/** The Templates button, and the dialog of starting points it opens. */
export function TemplateGallery({ isDisabled, onLoad, triggerRef }: TemplateGalleryProps) {
	return (
		<DialogTrigger>
			<Button isDisabled={isDisabled} ref={triggerRef} size="small">
				Templates
			</Button>
			<DialogOverlay isDismissable>
				{/* A fixed block size, so the dialog keeps its shape while a search narrows the results. */}
				<DialogSurface style={{ blockSize: '56rem', inlineSize: '72rem' }}>
					<DialogContent style={contentStyle}>
						{({ close }) => (
							<GalleryContent
								onChoose={(starter) => {
									close();
									onLoad(starter);
								}}
							/>
						)}
					</DialogContent>
				</DialogSurface>
			</DialogOverlay>
		</DialogTrigger>
	);
}

/** The sections below pad themselves, so their rules reach the edges of the dialog. */
const contentStyle = {
	display: 'flex',
	flexDirection: 'column',
	flexGrow: 1,
	padding: 0,
} as const satisfies CSSProperties;

const gutter = { initial: 'space.16', bp640: 'space.24' } as const;

const ALL = 'All';

const categories = [...new Set(templates.map(({ category }) => category))];

const categoryOptions = [ALL, ...categories].map((category) => {
	return { label: category, value: category };
}) as ReadonlyArray<{ label: string; value: CategoryFilter }>;

type CategoryFilter = TemplateCategory | typeof ALL;

type GalleryContentProps = { onChoose: (starter: PlaygroundStarter) => void };

function GalleryContent({ onChoose }: GalleryContentProps) {
	const [search, setSearch] = useState('');
	const [category, setCategory] = useState<CategoryFilter>(ALL);
	const matches = findTemplates(search, category);

	return (
		<Autocomplete inputValue={search} onInputChange={setSearch}>
			<Box
				borderBlockEndWidth="thin"
				borderColor="decorative"
				borderStyle="solid"
				borderWidth="none"
				flexShrink="0"
				paddingBlockEnd="space.16"
				paddingBlockStart="space.24"
				paddingInline={gutter}
			>
				<Stack gap="space.24">
					<DialogHeader showCloseButton title="Templates" />
					<Grid
						alignItems="center"
						columnGap="space.16"
						columns={{ initial: 1, bp640: '16rem minmax(0, 1fr)' }}
						gap="space.12"
					>
						<TextInputField
							aria-label="Search templates"
							autoComplete="off"
							// On a touch screen, focus would open the keyboard over the templates.
							// oxlint-disable-next-line jsx-a11y/no-autofocus
							autoFocus={window.matchMedia('(pointer: fine)').matches}
							placeholder="Search templates"
							prefix={<Icon name="search" size="small" />}
							size="small"
							type="search"
						/>
						{/* Room for the focus rings, which the scrollport would clip. */}
						<Bleed block="space.4" inline="space.4">
							<ScrollFade aria-label="Template categories" padding="space.4">
								{/* The categories scroll instead of shrinking into each other. */}
								<Box inlineSize="max-content">
									<TextToggleButtonGroup
										label="Category"
										onChange={setCategory}
										options={categoryOptions}
										value={category}
									/>
								</Box>
							</ScrollFade>
						</Bleed>
					</Grid>
					<VisuallyHidden role="status">
						{matches.length} {matches.length === 1 ? 'template' : 'templates'}
					</VisuallyHidden>
				</Stack>
			</Box>
			{/* The scrollport takes focus itself, so it also scrolls without the search field. */}
			<ScrollFade
				aria-label="Templates"
				axis="block"
				flexBasis="0"
				flexGrow="1"
				paddingBlock="space.24"
				paddingInline={gutter}
				// Room for the section heading above a card that the keyboard scrolls to. The minimum
				// lets the dialog scroll as a whole when the window is too short for a useful list.
				style={{ minBlockSize: '12rem', scrollPaddingBlock: vars.space['48'] }}
			>
				<Stack
					gap="space.40"
					renderRoot={(domProps) => (
						<ListBox
							{...domProps}
							aria-label="Templates"
							layout="grid"
							renderEmptyState={() => (
								<Stack alignItems="center" gap="space.12" paddingBlock="space.64">
									<Text elementType="p" fontWeight="emphasis">
										No templates match
									</Text>
									<Text color="secondary" elementType="p" textAlign="center">
										Try another word or category, or start from scratch.
									</Text>
								</Stack>
							)}
						>
							{categories.map((name) => (
								<TemplateSection
									key={name}
									name={name}
									onChoose={onChoose}
									templates={matches.filter((template) => template.category === name)}
								/>
							))}
						</ListBox>
					)}
					style={{ outline: 'none' }}
				/>
			</ScrollFade>
			<Box
				borderBlockStartWidth="thin"
				borderColor="decorative"
				borderStyle="solid"
				borderWidth="none"
				flexShrink="0"
				paddingBlock="space.12"
				paddingInline={gutter}
			>
				<Cluster gap="space.12" justifyContent="space-between">
					<Text color="secondary" elementType="p" typography="caption">
						Undo brings your code back.
					</Text>
					<Button onPress={() => onChoose(scratchStarter)} size="small">
						{scratchStarter.name}
					</Button>
				</Cluster>
			</Box>
		</Autocomplete>
	);
}

type TemplateSectionProps = GalleryContentProps & {
	name: TemplateCategory;
	templates: ReadonlyArray<PlaygroundTemplate>;
};

function TemplateSection({ name, onChoose, templates: group }: TemplateSectionProps) {
	if (group.length === 0) return null;

	return (
		<Grid
			columns="repeat(auto-fill, minmax(min(17rem, 100%), 1fr))"
			gap="space.16"
			renderRoot={(domProps) => (
				<ListBoxSection {...domProps} id={name}>
					<GridItem
						column="1 / -1"
						renderRoot={(itemProps) => (
							<Header {...itemProps}>
								<Text color="secondary" typography="label">
									{name}
								</Text>
							</Header>
						)}
					/>
					{group.map((template) => (
						<TemplateCard
							key={template.name}
							onChoose={() => onChoose(template)}
							template={template}
						/>
					))}
				</ListBoxSection>
			)}
		/>
	);
}

type TemplateCardProps = { onChoose: () => void; template: PlaygroundTemplate };

function TemplateCard({ onChoose, template }: TemplateCardProps) {
	return (
		<Box
			backgroundColor="surface.base"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			className={styles.card}
			display="flex"
			flexDirection="column"
			overflow="hidden"
			renderRoot={(domProps) => (
				<ListBoxItem {...domProps} id={template.name} onAction={onChoose} textValue={template.name}>
					<TemplatePreview Preview={template.Preview} />
					<Stack gap="space.12" padding="space.16">
						<Text elementType="div" fontWeight="emphasis" slot="label">
							{template.name}
						</Text>
						<Text color="secondary" elementType="div" slot="description" typography="caption">
							{template.description}
						</Text>
					</Stack>
				</ListBoxItem>
			)}
		/>
	);
}

const WHITESPACE_PATTERN = /\s+/;

/** Finds the templates in a category whose name, description, or category has every search word. */
function findTemplates(search: string, category: CategoryFilter): Array<PlaygroundTemplate> {
	const words = search.trim().toLowerCase().split(WHITESPACE_PATTERN);

	return templates.filter((template) => {
		if (category !== ALL && template.category !== category) return false;
		const text = `${template.name} ${template.description} ${template.category}`.toLowerCase();
		return words.every((word) => text.includes(word));
	});
}
