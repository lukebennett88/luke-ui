import { Button } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { cx } from '@luke-ui/react/utils';
import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { CodeBlock } from './code-block/code-block.js';
import * as styles from './example-code-preview.css.js';

const LINE_OPEN = '<span class="line">';
const LINE_OPEN_PREAMBLE = '<span class="line" data-preamble="">';

/**
 * How many leading lines are scaffolding: import statements, blank lines, and the opening of a
 * default-exported arrow function. The collapsed view hides them to show the JSX that matters. A
 * source that does not open that way hides nothing.
 */
function countPreambleLines(source: string): number {
	const lines = source.split('\n');
	let index = 0;
	let isInsideImport = false;

	while (index < lines.length) {
		const line = lines[index] ?? '';
		if (isInsideImport) {
			isInsideImport = !/\bfrom\s+['"][^'"]+['"];?\s*$/.test(line);
		} else if (line.startsWith('import ')) {
			isInsideImport = !/(?:\bfrom\s+)?['"][^'"]+['"];?\s*$/.test(line);
		} else if (line.trim() !== '') {
			break;
		}
		index++;
	}

	if (/^export default (?:async )?\(\) => \{\s*$/.test(lines[index] ?? '')) index++;
	// Never hide the whole source.
	return index < lines.length ? index : 0;
}

/** Whether the preamble ends by opening the default-exported arrow function. */
function isFunctionUnwrapped(source: string, preambleCount: number): boolean {
	const opener = source.split('\n')[preambleCount - 1] ?? '';
	return /^export default (?:async )?\(\) => \{\s*$/.test(opener);
}

/**
 * Marks the first `count` highlighted lines, and the last when `isClosingHidden`, so CSS can hide
 * them while collapsed.
 */
function markScaffoldingLines(html: string, count: number, isClosingHidden: boolean): string {
	const parts = html.split(LINE_OPEN);
	// `parts[0]` is the markup before the first line.
	const lastIndex = parts.length - 1;
	return parts
		.map((part, index) => {
			if (index === 0) return part;
			const isScaffolding = index <= count || (isClosingHidden && index === lastIndex);
			return (isScaffolding ? LINE_OPEN_PREAMBLE : LINE_OPEN) + part;
		})
		.join('');
}

export function ExampleCodePreview({
	html,
	source,
	title,
}: {
	html: string;
	source: string;
	title: string;
}) {
	const [isExpanded, setIsExpanded] = useState(false);
	const preambleCount = useMemo(() => countPreambleLines(source), [source]);
	const isUnwrapped = useMemo(
		() => preambleCount > 0 && isFunctionUnwrapped(source, preambleCount),
		[preambleCount, source],
	);
	const isClosingHidden = isUnwrapped && source.endsWith('\n};');
	const markedHtml = useMemo(
		() => markScaffoldingLines(html, preambleCount, isClosingHidden),
		[html, isClosingHidden, preambleCount],
	);
	const totalLines = source.split('\n').length;
	// Lines never wrap, so the line count says whether the preview clips. Hidden scaffolding counts
	// as expandable content, because expanding reveals it.
	const bodyLines = totalLines - preambleCount - (isClosingHidden ? 1 : 0);
	const canExpand = preambleCount > 0 || isClosingHidden || totalLines > styles.collapsedLineCount;
	const clipsBody = bodyLines > styles.collapsedLineCount;

	return (
		<div className={cx(styles.root, canExpand && styles.rootWithToggle)}>
			{/* Shiki escapes the source before the Vite plugin generates this HTML. */}
			<CodeBlock
				allowCopy={false}
				className={
					canExpand
						? cx(
								styles.collapsible,
								clipsBody && styles.fadesAtEnd,
								isUnwrapped && styles.dedented,
								isExpanded && styles.expanded,
							)
						: undefined
				}
				flush
				html={markedHtml}
				style={
					canExpand
						? ({
								[styles.collapsedLinesVar]: Math.min(bodyLines, styles.collapsedLineCount),
							} as CSSProperties)
						: undefined
				}
				viewportLabel={`${title} code`}
			/>
			{canExpand ? (
				<div className={styles.toggleAnchor}>
					<Button
						endContent={
							<Icon
								className={cx(styles.toggleIcon, isExpanded && styles.toggleIconExpanded)}
								name="chevronDown"
							/>
						}
						aria-expanded={isExpanded}
						onPress={() => setIsExpanded((prev) => !prev)}
						size="small"
					>
						{isExpanded ? 'Show less code' : 'Show full code'}
					</Button>
				</div>
			) : null}
		</div>
	);
}
