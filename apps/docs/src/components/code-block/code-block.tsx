import { IconButton } from '@luke-ui/react/icon-button';
import { ScrollFade } from '@luke-ui/react/scroll-fade';
import { cx } from '@luke-ui/react/utils';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useObjectRef } from '@react-aria/utils';
import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react';
import { useClipboardFeedback } from '../../lib/use-clipboard-feedback.js';
import * as styles from './code-block.css.js';

type FigureProps = ComponentPropsWithoutRef<'figure'>;

export interface CodeBlockProps extends Omit<FigureProps, 'children'> {
	/**
	 * Shows the copy control. MDX may pass the string `"true"` / `"false"`.
	 * @default true
	 */
	allowCopy?: boolean | 'true' | 'false';
	/** MDX `pre` children or other React nodes rendered inside `<pre>`. */
	children?: ReactNode;
	/** Plain source. Prefer this over children when the text is a string constant. */
	code?: string;
	/** Exact clipboard payload when rendered markup should not define what is copied. */
	copyText?: string;
	/** Drop outer margin and frame chrome so the block can sit flush under an example frame. */
	flush?: boolean;
	/** Shiki `<code>…</code>` markup. Docs CodeBlock owns the outer `<pre>`. */
	html?: string;
	ref?: Ref<HTMLElement>;
	/** Ref for the source `<pre>` element. */
	sourceRef?: Ref<HTMLPreElement>;
	/** Optional caption shown above the code. */
	title?: string;
	/** Accessible name for the scroll region. Defaults to the title or "Code". */
	viewportLabel?: string;
}

/**
 * Docs-owned code block. Plain `code`, Shiki `html`, or MDX `children` all render through the same
 * chrome (title, copy, scroll region). Syntax highlighting stays in the docs Shiki pipeline.
 */
export function CodeBlock({
	allowCopy: allowCopyProp = true,
	children,
	className,
	code,
	copyText,
	flush = false,
	html,
	sourceRef,
	title,
	viewportLabel = title ?? 'Code',
	...figureProps
}: CodeBlockProps) {
	const allowCopy = allowCopyProp !== false && allowCopyProp !== 'false';
	const sourceElementRef = useObjectRef(sourceRef);
	const { copy, status } = useClipboardFeedback<'code'>();
	const copyStatus = status?.state ?? 'idle';

	function handleCopy() {
		void copy('code', resolveCopyText({ code, copyText, sourceElement: sourceElementRef.current }));
	}

	const showOverlayCopy = allowCopy && title == null;
	const copyControl = allowCopy ? (
		<IconButton
			aria-label={copyStatus === 'copied' ? 'Copied' : 'Copy'}
			icon={copyStatus === 'copied' ? 'check' : 'copy'}
			onPress={handleCopy}
			size="small"
			tone="neutral"
		/>
	) : null;

	const liveMessage = { copied: 'Copied', error: 'Could not copy code', idle: '' }[copyStatus];

	return (
		// `not-prose` keeps Luke UI Prose spacing, list, and table rules out of the code block.
		// `dir="ltr"` matches Fumadocs: scroll and overlay copy stay physical-right in RTL docs.
		<figure
			{...figureProps}
			className={cx(
				styles.root,
				'not-prose',
				title != null && styles.titled,
				flush && styles.flush,
				className,
			)}
			dir="ltr"
		>
			{title != null ? (
				<div className={cx(styles.header, copyControl != null && styles.headerWithActions)}>
					<figcaption className={styles.title}>{title}</figcaption>
					{copyControl != null ? <div className={styles.actions}>{copyControl}</div> : null}
				</div>
			) : null}
			{showOverlayCopy && copyControl != null ? (
				<div className={cx(styles.actions, styles.overlayActions)}>{copyControl}</div>
			) : null}
			<ScrollFade
				aria-label={viewportLabel}
				className={cx(styles.viewport, showOverlayCopy && styles.viewportWithOverlayCopy)}
			>
				{html != null ? (
					// Shiki escapes source before the highlight plugin emits this markup.
					<pre
						className={styles.pre}
						dangerouslySetInnerHTML={{ __html: html }}
						ref={sourceElementRef}
					/>
				) : (
					<pre className={styles.pre} ref={sourceElementRef}>
						{code != null ? <code>{code}</code> : children}
					</pre>
				)}
			</ScrollFade>
			{allowCopy ? (
				<VisuallyHidden aria-live="polite" elementType="p" role="status">
					{liveMessage}
				</VisuallyHidden>
			) : null}
		</figure>
	);
}

function resolveCopyText({
	code,
	copyText,
	sourceElement,
}: {
	code: string | undefined;
	copyText: string | undefined;
	sourceElement: HTMLPreElement | null;
}): string {
	if (copyText != null) return copyText;
	if (code != null) return code;

	if (sourceElement == null) return '';

	const clone = sourceElement.cloneNode(true);
	if (clone instanceof HTMLElement) {
		for (const ignored of clone.querySelectorAll('.nd-copy-ignore')) {
			ignored.replaceWith('\n');
		}
		return clone.textContent ?? '';
	}

	return sourceElement.textContent ?? '';
}
