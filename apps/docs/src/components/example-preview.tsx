import { Box } from '@luke-ui/react/box';
import { createIcon } from '@luke-ui/react/icon';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import type { GroupImperativeHandle } from 'react-resizable-panels';
import { StoryWrapper } from '../lib/story-wrapper.js';
import type { PreviewWidth } from '../lib/story-wrapper.js';
import { useIsDesktop } from '../playground/use-is-desktop.js';
import * as styles from './example-preview.css.js';

export function ExamplePreview({
	children,
	layout,
	previewWidth,
	title,
}: {
	children: ReactNode;
	layout?: ComponentProps<typeof StoryWrapper>['layout'];
	previewWidth?: PreviewWidth;
	title: string;
}) {
	const isDesktop = useIsDesktop();
	const groupElement = useRef<HTMLDivElement>(null);
	const groupHandle = useRef<GroupImperativeHandle>(null);
	const [isCardWideEnough, setIsCardWideEnough] = useState(false);
	const previewId = useId();
	const outsideId = useId();
	const isResizable = isDesktop && isCardWideEnough;

	useEffect(() => {
		const element = groupElement.current;
		if (!element) return;
		const observer = new ResizeObserver(([entry]) => {
			if (!entry) return;
			setIsCardWideEnough(entry.contentRect.width >= styles.MIN_RESIZABLE_CARD_WIDTH);
		});
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		if (!isResizable)
			groupHandle.current?.setLayout({
				[previewId]: 100,
				[outsideId]: 0,
			});
	}, [isResizable, outsideId, previewId]);

	return (
		<Box backgroundColor="surface.subdued">
			<Group
				className={styles.previewGroup}
				disabled={!isResizable}
				elementRef={groupElement}
				groupRef={groupHandle}
				orientation="horizontal"
				resizeTargetMinimumSize={EXAMPLE_RESIZE_TARGET_MINIMUM_SIZE}
			>
				<Panel defaultSize="100%" id={previewId} minSize={isResizable ? MIN_PREVIEW_WIDTH : 0}>
					{/* Examples query this canvas's width. */}
					<Box className={styles.previewCanvas} overflow="hidden">
						<StoryWrapper layout={layout} previewWidth={previewWidth} stage>
							{children}
						</StoryWrapper>
					</Box>
				</Panel>
				<Separator
					aria-label={`${title} preview`}
					className={styles.previewSeparator}
					disabled={!isResizable}
					onDoubleClick={() => {
						groupHandle.current?.setLayout({
							[previewId]: 100,
							[outsideId]: 0,
						});
					}}
				>
					<ExamplePreviewResizeGrip />
				</Separator>
				<Panel
					className={styles.previewOutside}
					defaultSize={0}
					id={outsideId}
					minSize={isResizable ? OUTSIDE_STRIP_WIDTH : 0}
				>
					<div className={styles.previewOutsideFill} />
				</Panel>
			</Group>
		</Box>
	);
}

const MIN_PREVIEW_WIDTH = 320;
// Match space.12 in example-preview.css.ts.
const OUTSIDE_STRIP_WIDTH = 12;

const EXAMPLE_RESIZE_TARGET_MINIMUM_SIZE = { coarse: 32, fine: 32 };

const GripIcon = createIcon({
	path: (
		<>
			<path d="M8 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
			<path d="M8 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
			<path d="M8 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
			<path d="M14 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
			<path d="M14 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
			<path d="M14 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
		</>
	),
});

const GRIP_BLOCK_SIZE = '2rem';
const GRIP_INLINE_SIZE = '1rem';

function ExamplePreviewResizeGrip() {
	return (
		<Box
			alignItems="center"
			aria-hidden
			backgroundColor="surface.base"
			borderRadius="full"
			borderStyle="solid"
			borderWidth="thin"
			className={styles.previewGripState}
			data-example-preview-grip
			display="flex"
			elementType="span"
			justifyContent="center"
			overflow="hidden"
			position="absolute"
			style={{
				blockSize: GRIP_BLOCK_SIZE,
				inlineSize: GRIP_INLINE_SIZE,
				insetBlockStart: '50%',
				insetInlineStart: '50%',
			}}
		>
			{/* The dots fill the middle third of the icon's width, so the 1.5rem icon is cropped to the pill. */}
			<GripIcon style={{ blockSize: '1.5rem', flexShrink: 0, inlineSize: '1.5rem' }} />
		</Box>
	);
}
