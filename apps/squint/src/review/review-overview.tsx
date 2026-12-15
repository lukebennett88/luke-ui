import { Icon } from '@luke-ui/react/icon';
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
	if (groups.length === 0) return <p className={styles.empty}>No captures match these filters.</p>;
	return (
		<div className={styles.sheet}>
			<div aria-hidden className={styles.columns}>
				<span>Capture</span>
				<span>
					Before <span className={styles.columnDetail}>Baseline</span>
				</span>
				<span>
					After <span className={styles.columnDetail}>Pull request</span>
				</span>
				<span className={styles.statusHeading}>Status</span>
			</div>
			{groups.map(({ captures, id, label }) => (
				<section aria-label={label} key={id}>
					<h2 className={styles.groupHeading}>
						{label}
						<span className={styles.groupCount}>
							{captures.length} {captures.length === 1 ? 'capture' : 'captures'}
						</span>
					</h2>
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
		</div>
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
		<a
			aria-label={[label, detail, status].filter(Boolean).join(', ')}
			className={styles.row}
			href={href}
			id={`capture-${capture.id}`}
			onClick={(event) => {
				if (event.defaultPrevented || event.button !== 0) return;
				if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
				event.preventDefault();
				onOpen(capture);
			}}
			ref={ref}
		>
			<span className={styles.captureLabel}>
				<strong className={styles.captureName}>{label}</strong>
				<span className={styles.captureDetail}>{detail}</span>
			</span>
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
			<span className={styles.rowState}>
				<CaptureStateMark isFlagged={isFlagged} state={state} />
				{status}
				<Icon className={styles.rowArrow} name="chevronRight" size="xsmall" />
			</span>
		</a>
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
			<span className={styles.mobileLabel}>{SCREENSHOT_LABELS[kind]}</span>
			{message ? <span className={styles.message}>{message}</span> : null}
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
