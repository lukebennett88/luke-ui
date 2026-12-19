import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { Grid } from '@luke-ui/react/grid';
import { Icon } from '@luke-ui/react/icon';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { cx } from '@luke-ui/react/utils';
import { useRef, useState } from 'react';
import { imageUrl } from '../report/schema.js';
import type { Capture } from '../report/schema.js';
import { CaptureStateMark, captureStateLabel } from './capture-state.js';
import {
	captureWindow,
	missingScreenshot,
	regionWindow,
	SCREENSHOT_LABELS,
	screenshotSize,
} from './capture-window.js';
import type { ImageSize, ScreenshotKind, ScreenshotSizes } from './capture-window.js';
import type { DiffRegion } from './diff-regions.js';
import { captureLabel } from './examples.js';
import type { CaptureGroup } from './examples.js';
import { useNearViewport } from './layout-hooks.js';
import * as styles from './review-overview.css.js';
import type { SeenState } from './seen-store.js';
import { useRegions } from './stage.js';

/** Capture, Before, After, and Status. Narrow screens put the name and status above the previews. */
const COLUMNS = {
	initial: 'repeat(2, minmax(0, 1fr))',
	bp640: 'minmax(7rem, 1fr) repeat(2, minmax(0, 1.24fr)) 7rem',
} as const;

type ReviewOverviewProps = {
	baseUrl: string;
	groups: ReadonlyArray<CaptureGroup>;
	hrefForCapture: (capture: Capture) => string;
	isFlagged: (capture: Capture) => boolean;
	onOpen: (capture: Capture) => void;
	stateOf: (capture: Capture) => SeenState;
};

export function ReviewOverview({
	baseUrl,
	groups,
	hrefForCapture,
	isFlagged,
	onOpen,
	stateOf,
}: ReviewOverviewProps) {
	if (groups.length === 0)
		return (
			<Box className={styles.sheet} padding="space.16">
				<Text color="secondary" elementType="p" typography="label">
					No captures match these filters.
				</Text>
			</Box>
		);
	return (
		<Box backgroundColor="surface.raised" className={styles.sheet} marginBlockStart="space.24">
			<Box
				aria-hidden
				backgroundColor="surface.subdued"
				className={styles.columns}
				display={{ initial: 'none', bp640: 'block' }}
			>
				<Grid
					alignItems="center"
					columns={COLUMNS.bp640}
					gap="space.8"
					paddingBlock="space.8"
					paddingInline="space.12"
				>
					<ColumnHeading>Capture</ColumnHeading>
					<ColumnHeading detail="Baseline">Before</ColumnHeading>
					<ColumnHeading detail="Pull request">After</ColumnHeading>
					<ColumnHeading textAlign="end">Status</ColumnHeading>
				</Grid>
			</Box>
			{groups.map(({ captures, id, label }) => (
				<section aria-label={label} key={id}>
					<Box
						alignItems="baseline"
						backgroundColor="surface.subdued"
						className={styles.groupHeading}
						display="flex"
						flexWrap="wrap"
						gap="space.8"
						margin="0"
						paddingBlock="space.8"
						paddingInline="space.12"
						renderRoot={({ children, ...domProps }) => <h2 {...domProps}>{children}</h2>}
					>
						<Text fontWeight="heading" typography="label">
							{label}
						</Text>
						<Text color="secondary" fontVariantNumeric="tabular-nums" typography="caption">
							{captures.length} {captures.length === 1 ? 'capture' : 'captures'}
						</Text>
					</Box>
					{captures.map((capture) => (
						<CaptureRow
							baseUrl={baseUrl}
							capture={capture}
							href={hrefForCapture(capture)}
							isFlagged={isFlagged(capture)}
							key={imageUrl(baseUrl, capture.id, 'actual')}
							onOpen={onOpen}
							state={stateOf(capture)}
						/>
					))}
				</section>
			))}
		</Box>
	);
}

function ColumnHeading({
	children,
	detail,
	textAlign,
}: {
	children: string;
	detail?: string;
	textAlign?: 'end';
}) {
	return (
		<Text fontWeight="heading" textAlign={textAlign} typography="caption">
			{children}
			{detail ? (
				<Text color="secondary" fontWeight="label" typography="caption">
					{` ${detail}`}
				</Text>
			) : null}
		</Text>
	);
}

const PREVIEW_COUNT = 3;

type CaptureRowProps = Pick<ReviewOverviewProps, 'baseUrl' | 'onOpen'> & {
	capture: Capture;
	href: string;
	isFlagged: boolean;
	state: SeenState;
};

function CaptureRow({ baseUrl, capture, href, isFlagged, onOpen, state }: CaptureRowProps) {
	const ref = useRef<HTMLAnchorElement>(null);
	const isNear = useNearViewport(ref);
	const regions = useRegions(baseUrl, capture, isNear);
	const [sizes, setSizes] = useState<ScreenshotSizes>({});
	const full = captureWindow(capture, sizes);
	const crops = regions?.length
		? regions.slice(0, PREVIEW_COUNT).map((region) => ({
				bounds: regionWindow(region, full, true),
				key: `${region.x}:${region.y}`,
			}))
		: [{ bounds: full, key: 'full' }];
	const label = captureLabel(capture);
	const status = captureStateLabel(state, isFlagged);
	const detail = (() => {
		if (capture.status === 'added') return 'Added';
		if (capture.status === 'removed') return 'Removed';
		if (regions === undefined) return undefined;
		if (regions.length === 0) return 'Full capture';
		if (regions.length > PREVIEW_COUNT) return `${regions.length} regions · ${PREVIEW_COUNT} shown`;
		return `${regions.length} ${regions.length === 1 ? 'region' : 'regions'}`;
	})();

	return (
		<Grid
			alignItems="center"
			columns={COLUMNS}
			gap="space.8"
			paddingBlock={{ initial: 'space.8', bp640: 'space.4' }}
			paddingInline={{ initial: 'space.8', bp640: 'space.12' }}
			renderRoot={(domProps) => (
				<a
					{...domProps}
					aria-label={[label, detail, status].filter(Boolean).join(', ')}
					className={cx(domProps.className, styles.row)}
					href={href}
					id={`capture-${capture.id}`}
					onClick={(event) => {
						if (event.defaultPrevented || event.button !== 0) return;
						if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
						event.preventDefault();
						onOpen(capture);
					}}
					ref={(node) => {
						ref.current = node;
						domProps.ref(node);
					}}
				/>
			)}
		>
			<Stack className={styles.captureLabel} elementType="span" gap="space.4" minInlineSize="0">
				<Text fontWeight="heading" typography="label">
					{label}
				</Text>
				<Text className={styles.captureDetail} color="secondary" typography="caption">
					{detail}
				</Text>
			</Stack>
			{(['expected', 'actual'] as const).map((kind) => (
				<Preview
					capture={capture}
					crops={crops}
					isNear={isNear}
					key={kind}
					kind={kind}
					onLoad={(size) =>
						setSizes((previous) => {
							const last = previous[kind];
							if (last?.width === size.width && last.height === size.height) return previous;
							return { ...previous, [kind]: size };
						})
					}
					size={screenshotSize(capture, kind, sizes) ?? full}
					url={imageUrl(baseUrl, capture.id, kind)}
				/>
			))}
			<Cluster
				className={styles.rowState}
				elementType="span"
				flexWrap="nowrap"
				gap="space.4"
				justifySelf="end"
			>
				<CaptureStateMark isFlagged={isFlagged} state={state} />
				<Text color="secondary" typography="caption">
					{status}
				</Text>
				<Icon className={styles.rowArrow} name="chevronRight" size="xsmall" />
			</Cluster>
		</Grid>
	);
}

type PreviewProps = {
	capture: Capture;
	crops: ReadonlyArray<{ bounds: DiffRegion; key: string }>;
	isNear: boolean;
	kind: ScreenshotKind;
	onLoad: (size: ImageSize) => void;
	size: ImageSize;
	url: string;
};

function Preview({ capture, crops, isNear, kind, onLoad, size, url }: PreviewProps) {
	const [hasError, setHasError] = useState(false);
	const message =
		missingScreenshot(capture, kind) ?? (hasError ? 'Preview unavailable' : undefined);
	return (
		<span aria-hidden className={cx(styles.preview, kind === 'actual' && styles.afterPreview)}>
			<Text className={styles.mobileLabel} color="secondary" typography="caption">
				{SCREENSHOT_LABELS[kind]}
			</Text>
			{message ? (
				<Text className={styles.message} color="secondary" textAlign="center" typography="caption">
					{message}
				</Text>
			) : null}
			{isNear && !message
				? crops.map(({ bounds: crop, key }) => (
						<span className={styles.fragment} key={key}>
							<span
								className={styles.crop}
								style={{
									aspectRatio: `${crop.width} / ${crop.height}`,
									inlineSize: `min(100%, ${crop.width * 1.4}px, calc(3.625rem * ${crop.width / crop.height}))`,
								}}
							>
								<img
									alt=""
									className={styles.image}
									decoding="async"
									draggable={false}
									onError={() => setHasError(true)}
									onLoad={(event) => {
										const { naturalHeight, naturalWidth } = event.currentTarget;
										onLoad({ height: naturalHeight, width: naturalWidth });
									}}
									src={url}
									style={{
										inlineSize: `${(size.width / crop.width) * 100}%`,
										insetBlockStart: `${(-crop.y / crop.height) * 100}%`,
										insetInlineStart: `${(-crop.x / crop.width) * 100}%`,
									}}
								/>
							</span>
						</span>
					))
				: null}
		</span>
	);
}
