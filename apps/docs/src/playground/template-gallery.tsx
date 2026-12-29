import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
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
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useState } from 'react';
import type { Ref } from 'react';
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
				<DialogSurface className={styles.surface}>
					<DialogContent className={styles.content}>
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
			<Stack className={styles.header} gap="space.24">
				<DialogHeader showCloseButton title="Templates" />
				<div className={styles.filters}>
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
					<ScrollFade aria-label="Template categories" className={styles.categories}>
						<TextToggleButtonGroup
							label="Category"
							onChange={setCategory}
							options={categoryOptions}
							value={category}
						/>
					</ScrollFade>
				</div>
				<VisuallyHidden role="status">
					{matches.length} {matches.length === 1 ? 'template' : 'templates'}
				</VisuallyHidden>
			</Stack>
			<ListBox
				aria-label="Templates"
				className={styles.results}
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
				{categories.flatMap((name) => {
					const group = matches.filter((template) => template.category === name);
					if (group.length === 0) return [];
					return (
						<ListBoxSection className={styles.section} id={name} key={name}>
							<Header className={styles.sectionHeader}>{name}</Header>
							{group.map((template) => (
								<TemplateCard
									key={template.name}
									onChoose={() => onChoose(template)}
									template={template}
								/>
							))}
						</ListBoxSection>
					);
				})}
			</ListBox>
			<Cluster className={styles.footer} gap="space.12" justifyContent="space-between">
				<Text color="secondary" elementType="p" typography="caption">
					Undo brings your code back.
				</Text>
				<Button onPress={() => onChoose(scratchStarter)} size="small">
					{scratchStarter.name}
				</Button>
			</Cluster>
		</Autocomplete>
	);
}

type TemplateCardProps = { onChoose: () => void; template: PlaygroundTemplate };

function TemplateCard({ onChoose, template }: TemplateCardProps) {
	return (
		<ListBoxItem
			className={styles.card}
			id={template.name}
			onAction={onChoose}
			textValue={template.name}
		>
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
