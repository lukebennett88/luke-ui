import { Box } from '@luke-ui/react/box';
import { Code } from '@luke-ui/react/code';
import { ComboboxField, ComboboxItem } from '@luke-ui/react/combobox-field';
import { Grid } from '@luke-ui/react/grid';
import { Heading, HeadingLevels } from '@luke-ui/react/heading';
import { Kbd } from '@luke-ui/react/kbd';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import type { ReactNode } from 'react';
import type { HighlightedSource } from '../lib/highlighted-source.js';
import { HOME_COMBOBOX_HINT, HOME_FACTS } from '../lib/home-content.js';
import type { HomeFactId } from '../lib/home-content.js';
import { NotificationSettings } from '../samples/home/notification-settings.js';
import { CodeBlock } from './code-block/code-block.js';
import { DocsLink } from './docs-link.js';
import { HOME_COLUMNS } from './home-columns.js';
import * as styles from './home-facts.css.js';

// The samples are short enough to fit the code column at 1440px without scrolling.
const highlightedSamples = {
	...import.meta.glob<HighlightedSource>(
		['../samples/home/*.{ts,tsx}', '!../samples/home/type-error.tsx'],
		{ eager: true, import: 'default', query: '?highlight' },
	),
	// Twoslash renders the compiler's own error for this sample at build time.
	...import.meta.glob<HighlightedSource>('../samples/home/type-error.tsx', {
		eager: true,
		import: 'default',
		query: '?twoslash',
	}),
};

const TIME_ZONES = [
	{ id: 'utc', label: 'UTC' },
	{ id: 'australia-sydney', label: 'Australia/Sydney' },
	{ id: 'asia-singapore', label: 'Asia/Singapore' },
	{ id: 'europe-berlin', label: 'Europe/Berlin' },
	{ id: 'america-new-york', label: 'America/New_York' },
];

/** What each fact shows beside its text. */
const demonstrations: Record<HomeFactId, () => ReactNode> = {
	accessibility: () => (
		// The clip keeps the Combobox inside the panel at 320px with 200% text, where the control
		// grows wider than its container.
		<Panel className={styles.clip}>
			<Stack gap="space.16" style={{ maxInlineSize: '24rem' }}>
				<ComboboxField defaultItems={TIME_ZONES} label="Time zone">
					{(item) => <ComboboxItem>{item.label}</ComboboxItem>}
				</ComboboxField>
				<Text color="secondary" elementType="p" textWrap="pretty" typography="label">
					{withKeys(HOME_COMBOBOX_HINT)}
				</Text>
			</Stack>
		</Panel>
	),
	developerExperience: () => (
		// A live example over its source, like a docs example block. The code draws no top border
		// when flush, so the wrapper draws the hairline between them.
		<Panel className={styles.clip} isFlush>
			<Box padding={{ initial: 'space.24', bp768: 'space.32' }}>
				<NotificationSettings />
			</Box>
			<div className={styles.exampleCode}>
				<Sample isFlush path="../samples/home/notification-settings.tsx" />
			</div>
		</Panel>
	),
	flexibility: () => <Sample path="../samples/home/theme.ts" />,
	typeSafety: () => (
		<div className={styles.typeError}>
			<Sample path="../samples/home/type-error.tsx" />
		</div>
	),
};

/** Four facts about Luke UI, each beside the thing that shows it. */
export function HomeFacts() {
	return (
		<HeadingLevels>
			<Stack gap={{ initial: 'space.48', bp1024: 'space.64' }}>
				{HOME_FACTS.map((fact) => (
					<Box
						borderBlockEndWidth="none"
						borderBlockStartWidth="thin"
						borderColor="decorative"
						borderInlineEndWidth="none"
						borderInlineStartWidth="none"
						borderStyle="solid"
						elementType="section"
						key={fact.id}
						paddingBlockStart={{ initial: 'space.48', bp1024: 'space.64' }}
					>
						<Grid {...HOME_COLUMNS}>
							<Stack gap="space.24" maxInlineSize="container.448">
								<Heading className={styles.heading} typography="heading3">
									{fact.title}
								</Heading>
								<Text color="secondary" elementType="p" textWrap="pretty">
									{withInlineCode(fact.description)}
								</Text>
								{fact.link ? (
									<Text>
										<DocsLink to={fact.link.href}>{fact.link.label}</DocsLink>
									</Text>
								) : null}
							</Stack>
							<Box minInlineSize="0">{demonstrations[fact.id]()}</Box>
						</Grid>
					</Box>
				))}
			</Stack>
		</HeadingLevels>
	);
}

function Panel({
	children,
	className,
	isFlush = false,
}: {
	children: ReactNode;
	className?: string;
	isFlush?: boolean;
}) {
	return (
		<Box
			backgroundColor="surface.raised"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			className={className}
			padding={isFlush ? undefined : { initial: 'space.24', bp768: 'space.32' }}
		>
			{children}
		</Box>
	);
}

function Sample({ isFlush = false, path }: { isFlush?: boolean; path: string }) {
	const sample = highlightedSamples[path];
	if (!sample) throw new Error(`Home sample not found: ${path}`);
	return <CodeBlock copyText={sample.source} flush={isFlush} html={sample.html} />;
}

/** Renders text between backticks as code, so the page and its Markdown twin share one string. */
function withInlineCode(text: string): ReactNode {
	return text.split('`').map((part, index) =>
		// Odd segments sat between backticks.
		index % 2 === 1 ? <Code key={part}>{part}</Code> : part,
	);
}

/** Renders text between backticks as keyboard keys. */
function withKeys(text: string): ReactNode {
	return text.split('`').map((part, index) =>
		// Odd segments sat between backticks.
		index % 2 === 1 ? <Kbd key={part}>{part}</Kbd> : part,
	);
}
