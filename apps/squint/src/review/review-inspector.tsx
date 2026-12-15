import { Button } from '@luke-ui/react/button';
import { Icon, createIcon } from '@luke-ui/react/icon';
import { IconButton } from '@luke-ui/react/icon-button';
import type { MouseEvent } from 'react';
import type { Capture } from '../report/schema.js';
import { CaptureStateMark, FlagIcon, captureStateLabel } from './capture-state.js';
import type { DiffRegion } from './diff-regions.js';
import { captureGroup, captureLabel } from './examples.js';
import type { Zoom } from './review-params.js';
import * as styles from './review.css.js';
import type { SeenState } from './seen-store.js';
import { nextZoomForScale, ReviewImageStage } from './stage.js';
import type { CaptureView } from './stage.js';

const MinusIcon = createIcon({
	path: (
		<path d="M5 12h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={1.5} />
	),
});

const ZOOM_LABELS: Record<Zoom, string> = {
	'0.5': '50%',
	'1': '100%',
	'2': '200%',
	'4': '400%',
	fit: 'Fit',
	screen: 'Fit screen',
};

type ReviewInspectorProps = {
	baseUrl: string;
	capture: Capture;
	count: number;
	index: number;
	isCompact: boolean;
	isFlagged: boolean;
	onFlag: () => void;
	onOverview: () => void;
	onScaleChange: (scale: number) => void;
	onStep: (offset: number) => void;
	onViewChange: (patch: Partial<CaptureView>) => void;
	onViewed: () => void;
	overviewHref: string;
	regions: ReadonlyArray<DiffRegion> | undefined;
	scale: number;
	state: SeenState;
	view: CaptureView;
	willAdvance: boolean;
};

export function ReviewInspector(props: ReviewInspectorProps) {
	const {
		baseUrl,
		capture,
		count,
		index,
		isCompact,
		isFlagged,
		onFlag,
		onOverview,
		onScaleChange,
		onStep,
		onViewChange,
		onViewed,
		overviewHref,
		regions,
		scale,
		state,
		view,
		willAdvance,
	} = props;
	const regionCount = regions?.length ?? 0;
	const isRegionAvailable =
		capture.status === 'changed' && (regions === undefined || regionCount > 0);
	const activeRegion = Math.min(view.activeRegion ?? 0, Math.max(0, regionCount - 1));
	const isRegion = isRegionAvailable && view.mode === 'region';
	const size = isCompact ? 'small' : 'medium';
	const zoomOut = nextZoomForScale(view.zoom, -1, scale);
	const zoomIn = nextZoomForScale(view.zoom, 1, scale);
	let viewedLabel = willAdvance ? 'Viewed & next' : 'Mark viewed';
	if (state === 'seen') viewedLabel = 'Mark unviewed';

	return (
		<>
			<a
				className={styles.overviewLink}
				href={overviewHref}
				onClick={(event: MouseEvent<HTMLAnchorElement>) => {
					if (
						event.button !== 0 ||
						event.metaKey ||
						event.ctrlKey ||
						event.shiftKey ||
						event.altKey
					)
						return;
					event.preventDefault();
					onOverview();
				}}
			>
				<Icon name="arrowLeft" size="small" />
				Overview
			</a>
			<div className={styles.inspectorHeading}>
				<div>
					<h1 className={styles.inspectorTitle} id="review-heading" tabIndex={-1}>
						{captureLabel(capture)}
					</h1>
					<p className={styles.inspectorGroup}>{captureGroup(capture).label}</p>
				</div>
				<div aria-label="Capture navigation" className={styles.inspectorPager} role="group">
					<IconButton
						aria-label="Previous capture"
						icon="chevronLeft"
						isDisabled={index <= 0}
						onPress={() => onStep(-1)}
						size={size}
					/>
					<span className={styles.pagerPosition}>
						{index + 1} of {count}
					</span>
					<IconButton
						aria-label="Next capture"
						icon="chevronRight"
						isDisabled={index >= count - 1}
						onPress={() => onStep(1)}
						size={size}
					/>
				</div>
			</div>
			<div className={styles.inspectorFrame}>
				<div className={styles.inspectorTools}>
					<div className={styles.toolsGroup}>
						<div aria-label="Capture view" className={styles.segmented} role="group">
							<Button
								aria-pressed={isRegion}
								className={styles.segment}
								isDisabled={!isRegionAvailable}
								onPress={() => onViewChange({ mode: 'region' })}
								prominence="low"
								size="small"
							>
								Changed region
							</Button>
							<Button
								aria-pressed={!isRegion}
								className={styles.segment}
								onPress={() => onViewChange({ mode: 'full' })}
								prominence="low"
								size="small"
							>
								Full capture
							</Button>
						</div>
						{capture.status === 'changed' ? (
							<div aria-label="Comparison controls" className={styles.inlineControls} role="group">
								<Button
									aria-pressed={view.layout === 'compare'}
									className={styles.segment}
									onPress={() =>
										onViewChange({ layout: view.layout === 'compare' ? 'split' : 'compare' })
									}
									prominence="low"
									size="small"
								>
									Wipe
								</Button>
								<Button
									aria-pressed={view.highlight}
									className={styles.segment}
									onPress={() => onViewChange({ highlight: !view.highlight })}
									prominence="low"
									size="small"
								>
									Highlights
								</Button>
							</div>
						) : null}
						{isRegion && regionCount > 1 ? (
							<div aria-label="Changed regions" className={styles.inlineControls} role="group">
								<IconButton
									aria-label="Previous region"
									icon="chevronLeft"
									isDisabled={activeRegion === 0}
									onPress={() => onViewChange({ activeRegion: activeRegion - 1 })}
									prominence="low"
									size="small"
								/>
								<span aria-live="polite" className={styles.regionPosition}>
									Region {activeRegion + 1} of {regionCount}
								</span>
								<IconButton
									aria-label="Next region"
									icon="chevronRight"
									isDisabled={activeRegion >= regionCount - 1}
									onPress={() => onViewChange({ activeRegion: activeRegion + 1 })}
									prominence="low"
									size="small"
								/>
							</div>
						) : null}
					</div>
					<div aria-label="Zoom" className={styles.inlineControls} role="group">
						<IconButton
							aria-label="Zoom out"
							icon={<MinusIcon />}
							isDisabled={zoomOut === view.zoom}
							onPress={() => onViewChange({ zoom: zoomOut })}
							prominence="low"
							size="small"
						/>
						<Button
							aria-label={`Zoom ${ZOOM_LABELS[view.zoom]}. Reset zoom`}
							className={styles.zoomControl}
							onPress={() => onViewChange({ zoom: 'fit' })}
							prominence="low"
							size="small"
						>
							{ZOOM_LABELS[view.zoom]}
						</Button>
						<IconButton
							aria-label="Zoom in"
							icon="add"
							isDisabled={zoomIn === view.zoom}
							onPress={() => onViewChange({ zoom: zoomIn })}
							prominence="low"
							size="small"
						/>
					</div>
				</div>
				<ReviewImageStage
					baseUrl={baseUrl}
					capture={capture}
					onScaleChange={onScaleChange}
					onSplitChange={(split) => onViewChange({ split })}
					regions={regions}
					view={{ ...view, activeRegion }}
				/>
			</div>
			<div className={styles.inspectorFooter}>
				<span className={styles.currentState}>
					<CaptureStateMark isFlagged={isFlagged} state={state} />
					{captureStateLabel(state, isFlagged)}
				</span>
				<div className={styles.inspectorActions}>
					<Button
						aria-label="Flag capture"
						aria-pressed={isFlagged}
						isDisabled={!capture.fingerprint}
						onPress={onFlag}
						size={size}
						startContent={<FlagIcon size="small" />}
						prominence={isFlagged ? 'standard' : 'low'}
					>
						{isFlagged ? 'Flagged' : 'Flag'}
					</Button>
					<Button
						endContent={willAdvance ? <Icon name="arrowRight" size="small" /> : undefined}
						isDisabled={!capture.fingerprint}
						onPress={onViewed}
						prominence={state === 'seen' ? 'standard' : 'high'}
						size={size}
					>
						{viewedLabel}
					</Button>
				</div>
			</div>
		</>
	);
}
