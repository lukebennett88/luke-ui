import { Box } from '@luke-ui/react/box';
import { Icon } from '@luke-ui/react/icon';
import { LoadingSpinner } from '@luke-ui/react/loading-spinner';
import { Text } from '@luke-ui/react/text';
import { cx } from '@luke-ui/react/utils';
import { Suspense, use } from 'react';
import type { ComponentProps, ComponentType, JSX, ReactNode } from 'react';
import type { HighlightedSource } from '../lib/highlighted-source.js';
import { StoryWrapper } from '../lib/story-wrapper.js';
import type { PreviewWidth } from '../lib/story-wrapper.js';
import { DocsLink } from './docs-link.js';
import * as styles from './example-block.css.js';
import { ExampleCodePreview } from './example-code-preview.js';
import { ExamplePreview } from './example-preview.js';

type ExampleBlockProps = {
	src: string;
	title: string;
	layout?: ComponentProps<typeof StoryWrapper>['layout'];
	/** Constrains the rendered preview, not the example source, to a narrow inline size. */
	previewWidth?: PreviewWidth;
};

export function ExampleBlock(props: ExampleBlockProps): JSX.Element {
	return (
		<Suspense fallback={<ExampleLoadingState layout={props.layout} title={props.title} />}>
			<ExampleContent {...props} />
		</Suspense>
	);
}

function ExampleLoadingState({ layout, title }: Pick<ExampleBlockProps, 'layout' | 'title'>) {
	const loadingLabel = `Loading ${title} example`;
	const isFullBleed = layout === 'full-bleed';

	return (
		<ExampleFrame ariaLabel={loadingLabel} role="region" title={title}>
			<Box backgroundColor="surface.subdued" className={styles.stageLoading}>
				<StoryWrapper layout={layout} stage>
					<Box
						alignItems="center"
						display="flex"
						justifyContent="center"
						style={isFullBleed ? { minBlockSize: '6rem' } : undefined}
					>
						<LoadingSpinner aria-label={loadingLabel} />
					</Box>
				</StoryWrapper>
			</Box>
		</ExampleFrame>
	);
}

function ExampleContent({ layout, previewWidth, src, title }: ExampleBlockProps): JSX.Element {
	const slashIndex = src.indexOf('/');
	const component = src.slice(0, slashIndex);
	const name = src.slice(slashIndex + 1);
	const result = use(loadExample(component, name));

	if (!result.ok) {
		return (
			<Box
				borderColor="danger.strong"
				borderRadius="control"
				borderStyle="solid"
				borderWidth="thin"
				padding="space.16"
			>
				<Text color="danger" elementType="p">
					Failed to load example {component}/{name}: {result.error.message}
				</Text>
			</Box>
		);
	}

	const [PreviewComponent, highlightedSource] = result.data;

	return (
		<ExampleFrame
			actions={
				highlightedSource.playgroundHash != null ? (
					<PlaygroundLink playgroundHash={highlightedSource.playgroundHash} />
				) : null
			}
			ariaLabel={title}
			role="group"
			title={title}
		>
			<ExamplePreview layout={layout} previewWidth={previewWidth} title={title}>
				<PreviewComponent />
			</ExamplePreview>
			{/* Remount when the source changes so expand state resets without an effect. */}
			<ExampleCodePreview
				collapsedLineCount={highlightedSource.collapsedLineCount}
				html={highlightedSource.html}
				key={highlightedSource.source}
				source={highlightedSource.source}
				title={title}
			/>
		</ExampleFrame>
	);
}

type ExampleFrameProps = {
	actions?: ReactNode;
	ariaLabel: string;
	children: ReactNode;
	role: 'group' | 'region';
	title: string;
};

/**
 * A slim header names the example and holds its playground link on the page surface, above the
 * stage. The label keeps its context when the example is reached by a link or scrolled past its
 * heading. Copy lives with the code, in its top-right corner.
 */
function ExampleFrame({ actions, ariaLabel, children, role, title }: ExampleFrameProps) {
	return (
		<Box
			aria-label={ariaLabel}
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			className={cx(styles.frame, 'not-prose')}
			data-example-frame
			role={role}
		>
			<div className={styles.header}>
				<Text className={styles.title} color="secondary" elementType="div" typography="label">
					{title}
				</Text>
				{actions != null ? <div className={styles.actions}>{actions}</div> : null}
			</div>
			{children}
		</Box>
	);
}

/** The one action in the header: take the example into the playground. */
function PlaygroundLink({ playgroundHash }: { playgroundHash: string }) {
	return (
		<DocsLink
			appearance="button"
			hash={playgroundHash}
			prominence="low"
			size="small"
			startContent={<Icon name="externalLink" />}
			target="_blank"
			to="/playground"
		>
			Open in playground
		</DocsLink>
	);
}

const _modules = import.meta.glob<ComponentType>('../examples/*/*.tsx', {
	eager: false,
	import: 'default',
});

const _highlightedSources = import.meta.glob<HighlightedSource>('../examples/*/*.tsx', {
	eager: false,
	import: 'default',
	query: '?highlight',
});

type ExampleLoader = [() => Promise<ComponentType>, () => Promise<HighlightedSource>];

type ExampleTuple = [ComponentType, HighlightedSource];

type ExampleResult =
	| {
			ok: true;
			data: ExampleTuple;
	  }
	| {
			ok: false;
			error: Error;
	  };

const exampleCache = new Map<string, Promise<ExampleResult>>();

function findExample(component: string, name: string): ExampleLoader | null {
	const key = `../examples/${component}/${name}.tsx`;
	const loadModule = _modules[key];
	const loadHighlightedSource = _highlightedSources[key];

	if (!loadModule || !loadHighlightedSource) return null;

	return [loadModule, loadHighlightedSource];
}

function loadExample(component: string, name: string): Promise<ExampleResult> {
	const key = `${component}/${name}`;
	const cached = exampleCache.get(key);
	if (cached) return cached;

	const match = findExample(component, name);
	if (!match) {
		const promise = Promise.resolve({
			error: new Error(`Example not found: ${key}`),
			ok: false,
		} satisfies ExampleResult);
		exampleCache.set(key, promise);
		return promise;
	}

	const [loadModule, loadHighlightedSource] = match;
	const promise = Promise.all([loadModule(), loadHighlightedSource()])
		.then(([loadedComponent, loadedSource]): ExampleResult => ({
			data: [loadedComponent, loadedSource],
			ok: true,
		}))
		.catch((err): ExampleResult => ({
			error: err instanceof Error ? err : new Error(String(err)),
			ok: false,
		}));

	exampleCache.set(key, promise);
	return promise;
}
