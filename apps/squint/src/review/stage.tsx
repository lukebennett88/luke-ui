import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Grid } from '@luke-ui/react/grid';
import { createIcon } from '@luke-ui/react/icon';
import { Text } from '@luke-ui/react/text';
import { cx } from '@luke-ui/react/utils';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent, ReactNode, RefObject } from 'react';
import { Slider, SliderThumb, SliderTrack } from 'react-aria-components';
import { imageUrl } from '../report/schema.js';
import type { Capture } from '../report/schema.js';
import {
	captureWindow,
	missingScreenshot,
	regionWindow,
	SCREENSHOT_LABELS,
	screenshotSize,
} from './capture-window.js';
import type { ImageSize, ScreenshotKind } from './capture-window.js';
import { loadDiffRegions } from './diff-regions.js';
import type { DiffRegion } from './diff-regions.js';
import { stepZoom } from './review-params.js';
import type { Layout, Zoom } from './review-params.js';
import * as styles from './stage.css.js';

export type CaptureView = {
	activeRegion: number | undefined;
	highlight: boolean;
	layout: Layout;
	mode: 'region' | 'full';
	split: number;
	zoom: Zoom;
};

type ReviewImageStageProps = {
	baseUrl: string;
	capture: Capture;
	onSplitChange: (split: number) => void;
	onScaleChange?: (scale: number) => void;
	regions: ReadonlyArray<DiffRegion> | undefined;
	view: CaptureView;
};

export function ReviewImageStage(props: ReviewImageStageProps) {
	const { baseUrl, capture, view } = props;
	return (
		<Comparison key={`${imageUrl(baseUrl, capture.id, 'actual')}:${view.layout}`} {...props} />
	);
}

/** `undefined` while the diff loads. An empty array means there is no useful cropped region. */
export function useRegions(
	baseUrl: string,
	capture: Capture | undefined,
	isEnabled: boolean,
): ReadonlyArray<DiffRegion> | undefined {
	const url = capture?.status === 'changed' ? imageUrl(baseUrl, capture.id, 'diff') : undefined;
	const [state, setState] = useState<{ regions: ReadonlyArray<DiffRegion>; url: string }>();
	useEffect(() => {
		if (!url || !isEnabled) return;
		let isActive = true;
		void loadDiffRegions(url).then((diff) => {
			if (!isActive) return;
			const regions =
				diff?.regions.filter(
					(region) => region.width * region.height <= diff.width * diff.height * 0.8,
				) ?? [];
			setState({ regions, url });
		});
		return () => {
			isActive = false;
		};
	}, [isEnabled, url]);
	if (!url) return [];
	return state?.url === url ? state.regions : undefined;
}

type ImageLoad =
	| { status: 'loading'; attempt: number }
	| { status: 'failed'; attempt: number }
	| { status: 'ready'; attempt: number; size: ImageSize };

const initialLoad: ImageLoad = { attempt: 0, status: 'loading' };

function Comparison({
	baseUrl,
	capture,
	onScaleChange,
	onSplitChange,
	regions,
	view,
}: ReviewImageStageProps) {
	const firstCamera = useRef<HTMLDivElement>(null);
	const secondCamera = useRef<HTMLDivElement>(null);
	const [viewport, setViewport] = useState<ImageSize>({ height: 0, width: 0 });
	const [loads, setLoads] = useState<Record<ScreenshotKind, ImageLoad>>({
		actual: initialLoad,
		expected: initialLoad,
	});
	const [scrollLeft, setScrollLeft] = useState(0);
	const isRegionLoading =
		capture.status === 'changed' && view.mode === 'region' && regions === undefined;
	const isWipe = capture.status === 'changed' && view.layout === 'compare';
	const isPair = view.layout === 'split';
	const sizes = {
		actual: loads.actual.status === 'ready' ? loads.actual.size : undefined,
		expected: loads.expected.status === 'ready' ? loads.expected.size : undefined,
	};
	const full = captureWindow(capture, sizes);
	const activeIndex = view.activeRegion ?? 0;
	const active = regions?.[activeIndex];
	const crop = view.mode === 'region' && active ? regionWindow(active, full, false) : full;
	const scale = stageScale(crop, viewport, view.zoom, crop !== full);
	useEffect(() => {
		if (viewport.width && viewport.height) onScaleChange?.(scale);
	}, [onScaleChange, scale, viewport.height, viewport.width]);
	const width = crop.width * scale;
	const height = crop.height * scale;
	// Until regions arrive, keep the screenshots out of layout. They still load, then appear once at
	// their final crop instead of moving from the full-capture scale.
	const windowStyle = isRegionLoading
		? { display: 'none' }
		: { blockSize: height, inlineSize: width };
	const isScrollable = width > viewport.width || height > viewport.height;
	const visibleWidth = Math.min(width, viewport.width);
	const cut = (() => {
		if (!isWipe) return undefined;
		if (view.split === 0) return 0;
		if (view.split === 100) return width;
		return scrollLeft + (visibleWidth * view.split) / 100;
	})();

	useLayoutEffect(() => {
		const camera = firstCamera.current;
		if (!camera) return;
		function measure(element: HTMLDivElement) {
			const padding = getComputedStyle(element.firstElementChild as HTMLElement);
			const measuredWidth =
				element.clientWidth -
				parseFloat(padding.paddingInlineStart) -
				parseFloat(padding.paddingInlineEnd);
			const measuredHeight =
				element.clientHeight -
				parseFloat(padding.paddingBlockStart) -
				parseFloat(padding.paddingBlockEnd);
			setViewport((last) =>
				last.width === measuredWidth && last.height === measuredHeight
					? last
					: { height: measuredHeight, width: measuredWidth },
			);
		}
		measure(camera);
		const observer = new ResizeObserver(() => measure(camera));
		observer.observe(camera);
		return () => observer.disconnect();
	}, []);

	useLayoutEffect(() => {
		if (view.mode === 'region') return;
		firstCamera.current?.scrollTo(0, 0);
		secondCamera.current?.scrollTo(0, 0);
	}, [view.mode]);

	useLayoutEffect(() => {
		if (view.mode !== 'region') return;
		for (const camera of [firstCamera.current, secondCamera.current]) {
			if (!camera) continue;
			camera.scrollTo(
				(camera.scrollWidth - camera.clientWidth) / 2,
				(camera.scrollHeight - camera.clientHeight) / 2,
			);
		}
	}, [crop.x, crop.y, activeIndex, width, height, view.mode]);

	function onScroll(source: HTMLDivElement, target: HTMLDivElement | null) {
		if (isWipe) setScrollLeft(source.scrollLeft);
		if (
			target &&
			(target.scrollLeft !== source.scrollLeft || target.scrollTop !== source.scrollTop)
		) {
			target.scrollTo(source.scrollLeft, source.scrollTop);
		}
	}

	function imageProps(kind: ScreenshotKind): StageImageProps {
		const load = loads[kind];
		const url = imageUrl(baseUrl, capture.id, kind);
		function update(next: ImageLoad) {
			setLoads((current) =>
				current[kind].attempt === load.attempt ? { ...current, [kind]: next } : current,
			);
		}
		return {
			alt: `${SCREENSHOT_LABELS[kind]} screenshot of ${capture.id}`,
			bounds: crop,
			clipStart: kind === 'actual' ? cut : undefined,
			load,
			missing: missingScreenshot(capture, kind),
			onError: () => update({ attempt: load.attempt, status: 'failed' }),
			onLoad: (size) => update({ attempt: load.attempt, size, status: 'ready' }),
			onRetry: () => update({ attempt: load.attempt + 1, status: 'loading' }),
			scale,
			size: screenshotSize(capture, kind, sizes) ?? full,
			url: load.attempt === 0 ? url : `${url}?retry=${load.attempt}`,
		};
	}

	const primaryKind = capture.status === 'removed' || isPair ? 'expected' : 'actual';
	const primary = imageProps(primaryKind);
	const secondary = isPair ? imageProps('actual') : undefined;
	const underneath = isWipe ? imageProps('expected') : undefined;
	const outlines = view.highlight
		? regions?.filter((region) => crop === full || region === active)
		: undefined;
	const primaryLabel = isWipe ? 'Before and After' : SCREENSHOT_LABELS[primaryKind];

	return (
		<Grid columns={isPair ? 2 : 1}>
			<Box className={styles.panel} minInlineSize="0">
				<PanelLabel>{primaryLabel}</PanelLabel>
				<Box className={styles.cameraShell} position="relative">
					<Camera
						cameraRef={firstCamera}
						isScrollable={isScrollable}
						label={`${primaryLabel} screenshot viewport`}
						onScroll={(source) => onScroll(source, secondCamera.current)}
					>
						<div className={styles.window} style={windowStyle}>
							{underneath ? <StageImage {...underneath} /> : null}
							<StageImage {...primary} />
							{!primary.missing ? (
								<Outlines active={active} bounds={crop} regions={outlines} scale={scale} />
							) : null}
						</div>
					</Camera>
					{!isRegionLoading &&
					isWipe &&
					primary.load.status === 'ready' &&
					underneath?.load.status === 'ready' ? (
						<WipeDivider onChange={onSplitChange} split={view.split} width={visibleWidth} />
					) : null}
					{isRegionLoading ? (
						<StatusOverlay>
							<Text role="status" textAlign="center" typography="caption">
								Loading changed regions…
							</Text>
						</StatusOverlay>
					) : (
						<ImageStatus {...primary} />
					)}
					{!isRegionLoading && primary.load.status === 'ready' && underneath ? (
						<ImageStatus {...underneath} />
					) : null}
				</Box>
			</Box>
			{secondary ? (
				<Box className={styles.panel} minInlineSize="0">
					<PanelLabel color="accent">After</PanelLabel>
					<Box className={styles.cameraShell} position="relative">
						<Camera
							cameraRef={secondCamera}
							isScrollable={isScrollable}
							label="After screenshot viewport"
							onScroll={(source) => onScroll(source, firstCamera.current)}
						>
							<div className={styles.window} style={windowStyle}>
								<StageImage {...secondary} />
								{!secondary.missing ? (
									<Outlines active={active} bounds={crop} regions={outlines} scale={scale} />
								) : null}
							</div>
						</Camera>
						{isRegionLoading ? (
							<StatusOverlay aria-hidden>
								<Text textAlign="center" typography="caption">
									Loading changed regions…
								</Text>
							</StatusOverlay>
						) : (
							<ImageStatus {...secondary} />
						)}
					</Box>
				</Box>
			) : null}
		</Grid>
	);
}

function PanelLabel({
	children,
	color = 'secondary',
}: {
	children: string;
	color?: 'accent' | 'secondary';
}) {
	return (
		<Box
			backgroundColor="surface.raised"
			className={styles.panelLabel}
			paddingBlock="space.8"
			paddingInline="space.12"
		>
			<Text color={color} fontWeight="heading" typography="caption">
				{children}
			</Text>
		</Box>
	);
}

/** Centres loading and error messages over a camera without blocking it. */
function StatusOverlay({ children, ...props }: { 'aria-hidden'?: boolean; children: ReactNode }) {
	return (
		<Box
			{...props}
			alignContent="center"
			className={styles.imageStatus}
			display="grid"
			gap="space.8"
			inset="0"
			justifyItems="center"
			paddingInline="space.8"
			position="absolute"
		>
			{children}
		</Box>
	);
}

function stageScale(bounds: DiffRegion, viewport: ImageSize, zoom: Zoom, isCropped: boolean) {
	if (zoom !== 'fit' && zoom !== 'screen') return Number(zoom);
	const fitWidth = (viewport.width || bounds.width) / bounds.width;
	const fitHeight = (viewport.height || bounds.height) / bounds.height;
	if (isCropped) return Math.min(2, fitWidth, fitHeight);
	if (zoom === 'screen') return Math.min(1, fitWidth, fitHeight);
	return Math.min(1, fitWidth);
}

/** Step past the rendered scale when leaving a fitted view. */
export function nextZoomForScale(zoom: Zoom, direction: -1 | 1, scale: number): Zoom {
	if (zoom !== 'fit' && zoom !== 'screen') return stepZoom(zoom, direction);
	const levels = ['0.5', '1', '2', '4'] as const;
	const candidates = direction === 1 ? levels : (['4', '2', '1', '0.5'] as const);
	return (
		candidates.find((level) => (direction === 1 ? Number(level) > scale : Number(level) < scale)) ??
		zoom
	);
}

type CameraProps = {
	cameraRef: RefObject<HTMLDivElement | null>;
	children: ReactNode;
	isScrollable: boolean;
	label: string;
	onScroll: (element: HTMLDivElement) => void;
};

function Camera({ cameraRef, children, isScrollable, label, onScroll }: CameraProps) {
	const pan = useRef<{ x: number; y: number } | undefined>(undefined);
	const [isPanning, setIsPanning] = useState(false);

	function startPan(event: PointerEvent<HTMLDivElement>) {
		if (event.pointerType !== 'mouse' || event.button !== 0 || event.target === event.currentTarget)
			return;
		pan.current = { x: event.clientX, y: event.clientY };
		event.currentTarget.setPointerCapture(event.pointerId);
		setIsPanning(true);
	}

	function movePan(event: PointerEvent<HTMLDivElement>) {
		const previous = pan.current;
		if (!previous) return;
		pan.current = { x: event.clientX, y: event.clientY };
		event.currentTarget.scrollBy(previous.x - event.clientX, previous.y - event.clientY);
		onScroll(event.currentTarget);
	}

	function endPan() {
		pan.current = undefined;
		setIsPanning(false);
	}

	return (
		// Native scrolling handles keyboard and touch. Mouse drag is an additional affordance.
		<div
			aria-label={label}
			className={cx(styles.camera, isScrollable && styles.pannable, isPanning && styles.panning)}
			dir="ltr"
			onLostPointerCapture={endPan}
			onPointerDown={isScrollable ? startPan : undefined}
			onPointerMove={isScrollable ? movePan : undefined}
			onScroll={(event) => onScroll(event.currentTarget)}
			ref={cameraRef}
			role="region"
			// oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
			tabIndex={isScrollable ? 0 : undefined}
		>
			<div className={styles.cameraContent}>{children}</div>
		</div>
	);
}

type StageImageProps = {
	alt: string;
	bounds: DiffRegion;
	clipStart: number | undefined;
	load: ImageLoad;
	missing: string | undefined;
	onError: () => void;
	onLoad: (size: ImageSize) => void;
	onRetry: () => void;
	scale: number;
	size: ImageSize;
	url: string;
};

function StageImage({
	alt,
	bounds,
	clipStart,
	load,
	missing,
	onError,
	onLoad,
	scale,
	size,
	url,
}: StageImageProps) {
	if (missing || load.status === 'failed') return null;
	return (
		<div
			className={cx(styles.imageLayer, clipStart !== undefined && styles.wipeLayer)}
			style={clipStart === undefined ? undefined : { clipPath: `inset(0 0 0 ${clipStart}px)` }}
		>
			<img
				alt={alt}
				className={cx(styles.image, scale > 2 && styles.pixelated)}
				decoding="async"
				draggable={false}
				key={url}
				onError={onError}
				onLoad={(event) => {
					const { naturalHeight, naturalWidth } = event.currentTarget;
					onLoad({ height: naturalHeight, width: naturalWidth });
				}}
				src={url}
				style={{
					blockSize: size.height * scale,
					inlineSize: size.width * scale,
					insetBlockStart: -bounds.y * scale,
					insetInlineStart: -bounds.x * scale,
					visibility: load.status === 'loading' ? 'hidden' : undefined,
				}}
			/>
		</div>
	);
}

function ImageStatus({ alt, load, missing, onRetry }: StageImageProps) {
	if (!missing && load.status === 'ready') return null;
	const message =
		missing ?? (load.status === 'failed' ? 'Screenshot unavailable' : 'Loading screenshot…');
	return (
		<StatusOverlay>
			<Text
				aria-label={missing ? undefined : `${message} (${alt})`}
				role="status"
				textAlign="center"
				typography="caption"
			>
				{message}
			</Text>
			{!missing && load.status === 'failed' ? (
				<Button className={styles.retry} onPress={onRetry} prominence="low" size="small">
					Retry
				</Button>
			) : null}
		</StatusOverlay>
	);
}

function Outlines({
	active,
	bounds,
	regions,
	scale,
}: {
	active: DiffRegion | undefined;
	bounds: DiffRegion;
	regions: ReadonlyArray<DiffRegion> | undefined;
	scale: number;
}) {
	return regions?.map((region) => (
		<span
			aria-hidden
			className={cx(styles.outline, region === active && styles.outlineActive)}
			key={`${region.x}:${region.y}`}
			style={{
				blockSize: region.height * scale,
				inlineSize: region.width * scale,
				insetBlockStart: (region.y - bounds.y) * scale,
				insetInlineStart: (region.x - bounds.x) * scale,
			}}
		/>
	));
}

const GripIcon = createIcon({
	path: <path d="M9 7v10M15 7v10" />,
});

function WipeDivider({
	onChange,
	split,
	width,
}: {
	onChange: (split: number) => void;
	split: number;
	width: number;
}) {
	return (
		<Slider
			aria-label="Before and After divider"
			className={styles.divider}
			formatOptions={{ maximumFractionDigits: 0, style: 'unit', unit: 'percent' }}
			maxValue={100}
			minValue={0}
			onChange={(value) => onChange(Array.isArray(value) ? (value[0] ?? 50) : value)}
			style={{ inlineSize: width }}
			value={split}
		>
			<SliderTrack className={styles.dividerTrack} dir="ltr">
				<SliderThumb className={styles.dividerThumb}>
					<span aria-hidden className={styles.dividerHandle}>
						<GripIcon size="xsmall" />
					</span>
				</SliderThumb>
			</SliderTrack>
		</Slider>
	);
}
