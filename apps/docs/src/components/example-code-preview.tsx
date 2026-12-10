import { Button } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { IconButton } from '@luke-ui/react/icon-button';
import { cx } from '@luke-ui/react/utils';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import { useCopyButton } from '../lib/use-copy-button.js';
import { CodeBlock } from './code-block/code-block.js';
import * as styles from './example-code-preview.css.js';

export function ExampleCodePreview({
	collapsedLineCount,
	html,
	source,
	title,
}: {
	collapsedLineCount: number;
	html: string;
	source: string;
	title: string;
}) {
	const [isExpanded, setIsExpanded] = useState(false);
	const codeId = useId();
	const [copyStatus, onCopy] = useCopyButton(async () => {
		// The full source, imports included, whatever the collapsed view shows.
		await navigator.clipboard.writeText(source);
	});
	const copyLabel = { idle: 'Copy code', copied: 'Copied', error: 'Could not copy code' }[
		copyStatus
	];
	// Lines never wrap, so the line count says whether the collapsed view clips.
	const clipsBody = collapsedLineCount > styles.collapsedLineCount;
	const canExpand = clipsBody || collapsedLineCount < source.split('\n').length;

	return (
		<div className={cx(styles.root, canExpand && styles.rootWithToggle)}>
			{/* Shiki escapes the source before the Vite plugin generates this HTML. */}
			<CodeBlock
				allowCopy={false}
				className={cx(
					styles.code,
					canExpand && styles.collapsible,
					canExpand && clipsBody && styles.fadesAtEnd,
					canExpand && isExpanded && styles.expanded,
				)}
				flush
				html={html}
				id={codeId}
				style={
					canExpand
						? ({
								[styles.collapsedLinesVar]: Math.min(collapsedLineCount, styles.collapsedLineCount),
							} as CSSProperties)
						: undefined
				}
				viewportLabel={`${title} code`}
			/>
			{/* The code's own gutter keeps every line, expanded or not, clear of this button. */}
			<div className={styles.copyAnchor}>
				<IconButton
					aria-label={copyLabel}
					icon={copyStatus === 'copied' ? 'check' : 'copy'}
					onPress={onCopy}
					tone="neutral"
				/>
			</div>
			<VisuallyHidden aria-live="polite" role="status">
				{copyStatus === 'idle' ? '' : copyLabel}
			</VisuallyHidden>
			{canExpand ? (
				<div className={styles.toggleAnchor}>
					<Button
						endContent={
							<Icon
								className={cx(styles.toggleIcon, isExpanded && styles.toggleIconExpanded)}
								name="chevronDown"
							/>
						}
						aria-controls={codeId}
						aria-expanded={isExpanded}
						onPress={() => setIsExpanded((prev) => !prev)}
						size="small"
					>
						{isExpanded ? 'Hide code' : 'Show full code'}
					</Button>
				</div>
			) : null}
		</div>
	);
}
