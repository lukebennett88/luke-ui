import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Code } from '@luke-ui/react/code';
import { Grid } from '@luke-ui/react/grid';
import { Heading, HeadingLevels } from '@luke-ui/react/heading';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ThemeControls } from '../appearance/theme-controls.js';
import type { HighlightedSource } from '../lib/highlighted-source.js';
import { HOME_FACTS } from '../lib/home-content.js';
import type { HomeFactId } from '../lib/home-content.js';
import NotificationSettings from '../samples/home/notification-settings.js';
import { CodeBlock } from './code-block/code-block.js';
import { DocsLink } from './docs-link.js';
import { HomeAccessibilityOverview } from './home-accessibility-overview.js';
import { HOME_COLUMNS } from './home-columns.js';
import * as styles from './home-facts.css.js';

// The samples are short enough to fit the code column at 1440px without scrolling.
const highlightedSamples = {
	...import.meta.glob<HighlightedSource>(
		['../samples/home/*.tsx', '!../samples/home/type-error.tsx'],
		{ eager: true, import: 'default', query: '?highlight' },
	),
	// Twoslash renders the compiler's own error for this sample at build time.
	...import.meta.glob<HighlightedSource>('../samples/home/type-error.tsx', {
		eager: true,
		import: 'default',
		query: '?twoslash',
	}),
};

const notifications = getSample('../samples/home/notification-settings.tsx');

/** What each fact shows beside its text. */
const demonstrations: Record<HomeFactId, () => ReactNode> = {
	accessibility: () => (
		<Panel>
			<HomeAccessibilityOverview />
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
				<CodeBlock
					copyText={notifications.source}
					flush
					html={notifications.html}
					title="notifications.tsx"
				/>
			</div>
		</Panel>
	),
	flexibility: () => (
		<Panel>
			<ThemeControls />
		</Panel>
	),
	typeSafety: () => <TypeSafetyExample />,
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
								<Heading className={styles.heading} typography="heading2">
									{fact.title}
								</Heading>
								<Text color="secondary" elementType="p" textWrap="pretty">
									{withInlineCode(fact.description)}
								</Text>
								{fact.link ? (
									<Text>
										<DocsLink
											hash={
												fact.id === 'developerExperience'
													? (notifications.playgroundHash ?? undefined)
													: undefined
											}
											to={fact.link.href}
										>
											{fact.link.label}
										</DocsLink>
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

function TypeSafetyExample() {
	const [isFixed, setIsFixed] = useState(false);
	const error = getSample('../samples/home/type-error.tsx');
	const fixed = getSample('../samples/home/type-correct.tsx');

	return (
		<Panel className={styles.clip} isFlush>
			<Box className={styles.typeError} display="grid">
				<CodeBlock
					copyText={error.source}
					flush
					html={error.html}
					inert={isFixed}
					title="save-button.tsx"
				/>
				<CodeBlock
					copyText={fixed.source}
					flush
					html={fixed.html}
					inert={!isFixed}
					title="save-button.tsx"
				/>
			</Box>
			<Cluster alignItems="center" className={styles.exampleCode} gap="space.12" padding="space.12">
				<Button onPress={() => setIsFixed(!isFixed)} size="small">
					{isFixed ? 'Restore error' : 'Use “high”'}
				</Button>
				<Text color="secondary" role="status" typography="label">
					{isFixed ? 'No type errors' : '1 type error'}
				</Text>
			</Cluster>
		</Panel>
	);
}

function getSample(path: string) {
	const sample = highlightedSamples[path];
	if (!sample) throw new Error(`Home sample not found: ${path}`);
	return sample;
}

/** Renders text between backticks as code, so the page and its Markdown twin share one string. */
function withInlineCode(text: string): ReactNode {
	return text.split('`').map((part, index) =>
		// Odd segments sat between backticks.
		index % 2 === 1 ? <Code key={part}>{part}</Code> : part,
	);
}
