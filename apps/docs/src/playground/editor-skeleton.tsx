import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { LoadingSkeleton } from '@luke-ui/react/loading-skeleton';
import { LoadingSpinner } from '@luke-ui/react/loading-spinner';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Text } from '@luke-ui/react/text';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import shapeScript from '../generated/editor-skeleton-script.iife.js?raw';
import { toSkeletonLines } from './playground-editor-shape.js';
import * as styles from './playground.css.js';

/**
 * Placeholder that mirrors the code the editor is about to show: one bar per
 * line, matching each line's indentation and length. Metrics (font, line
 * height, gutter, padding) are kept in sync with the Monaco options in
 * `editor.tsx` so the swap to the real editor lands every line where its bar
 * was. `showPill` is owned by the page so the indicator stays stable while the
 * skeleton remounts across loading phases (SSR fallback → Suspense → Monaco
 * init).
 */
export function EditorSkeleton({ code, showPill }: { code: string; showPill: boolean }) {
	return (
		<div className={styles.editorSkeleton} role="status">
			<VisuallyHidden>Loading editor</VisuallyHidden>
			{toSkeletonLines(code).map((line, index) => (
				<Cluster
					aria-hidden
					alignItems="center"
					data-line
					flexWrap="nowrap"
					key={index}
					style={{ blockSize: '20px' }}
				>
					<Box
						className={styles.skeletonLineNumber}
						data-line-number
						elementType="span"
						flexShrink="0"
						style={{ inlineSize: '3ch' }}
					>
						{index + 1}
					</Box>
					<Box
						className={styles.skeletonLineContent}
						elementType="span"
						flexBasis="auto"
						flexGrow="1"
						flexShrink="1"
						minInlineSize="0"
						overflow="hidden"
						paddingInlineEnd="space.16"
					>
						{line.length > 0 ? (
							// Sized via custom properties (not style properties) so
							// editor-skeleton-script.js can write byte-identical inline
							// styles — camelCase style keys would trip hydration diffing.
							<LoadingSkeleton
								className={styles.skeletonBar}
								data-line-bar
								style={{
									// @ts-expect-error custom properties are not in the style type
									'--indent': `${line.indent}ch`,
									'--length': `${line.length}ch`,
								}}
							/>
						) : null}
					</Box>
				</Cluster>
			))}
			{showPill ? (
				<Cluster
					aria-hidden
					inset="0"
					justifyContent="center"
					position="absolute"
					style={{ pointerEvents: 'none' }}
				>
					<LoadingPill label="Loading editor" />
				</Cluster>
			) : null}
		</div>
	);
}

/**
 * Rewrites the server-rendered skeleton to the shape of the shared code before
 * first paint; see `editor-skeleton-script.ts` (compiled by `vp pack` during
 * `docs#generate`, inlined via `?raw`). Render it in the pre-hydration
 * fallback only, directly after the skeleton — the script finds its skeleton
 * as `document.currentScript.previousElementSibling`.
 */
export function EditorSkeletonShapeScript() {
	return <script dangerouslySetInnerHTML={{ __html: shapeScript }} />;
}

/** Shared loading indicator so the editor and preview speak the same language. */
export function LoadingPill({ label }: { label: string }) {
	return (
		<Box
			backgroundColor="surface.raised"
			borderColor="decorative"
			borderRadius="full"
			borderStyle="solid"
			borderWidth="thin"
			paddingBlock="space.4"
			paddingInline="space.12"
		>
			<Text color="secondary" elementType="div" shouldDisableTrim typography="caption">
				<Lockup gap="space.8">
					<LockupRail>
						<LoadingSpinner aria-hidden size="small" />
					</LockupRail>
					<LockupBody>{label}</LockupBody>
				</Lockup>
			</Text>
		</Box>
	);
}
