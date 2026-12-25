import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Icon, createIcon } from '@luke-ui/react/icon';
import { IconButton } from '@luke-ui/react/icon-button';
import { Text } from '@luke-ui/react/text';
import { useState } from 'react';
import type { MouseEvent } from 'react';
import type { PressEvent } from 'react-aria-components';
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
	isCompact: boolean;
	isFlagged: boolean;
	onFlag: () => void;
	onOverview: () => void;
	onScaleChange: (scale: number) => void;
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
		isCompact,
		isFlagged,
		onFlag,
		onOverview,
		onScaleChange,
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
	let regionLabel = 'Region …';
	if (regions !== undefined) {
		regionLabel =
			regionCount === 0
				? 'No regions'
				: `Region ${Math.min(view.activeRegion ?? 0, regionCount - 1) + 1} of ${regionCount}`;
	}
	const [animateSegment, setAnimateSegment] = useState(false);
	const isRegionAvailable =
		capture.status === 'changed' && (regions === undefined || regionCount > 0);
	const activeRegion = Math.min(view.activeRegion ?? 0, Math.max(0, regionCount - 1));
	const isRegion = isRegionAvailable && view.mode === 'region';
	const size = isCompact ? 'small' : 'medium';
	const zoomOut = nextZoomForScale(view.zoom, -1, scale);
	const zoomIn = nextZoomForScale(view.zoom, 1, scale);

	function changeMode(mode: CaptureView['mode'], pointerType: PressEvent['pointerType']) {
		const isPointer = pointerType !== 'keyboard' && pointerType !== 'virtual';
		// Pressing the current mode moves nothing, so no transition would end and clear the flag.
		setAnimateSegment(isPointer && isRegion !== (mode === 'region'));
		onViewChange({ mode });
	}

	let viewedLabel = willAdvance ? 'Viewed & next' : 'Mark viewed';
	if (state === 'seen') viewedLabel = 'Mark unviewed';

	return (
		<>
			<Cluster gap="space.12">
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
				<Text color="secondary" typography="caption">
					{captureGroup(capture).label}
				</Text>
			</Cluster>
			<Box marginBlockEnd="space.16" marginBlockStart="space.8">
				<Heading
					id="review-heading"
					level={1}
					shouldDisableTrim
					tabIndex={-1}
					typography="heading2"
				>
					{captureLabel(capture)}
				</Heading>
			</Box>
			<Box borderColor="decorative" borderRadius="surface" borderStyle="solid" borderWidth="thin">
				<Box
					alignItems="center"
					backgroundColor="surface.subdued"
					borderBlockEndWidth="thin"
					borderColor="decorative"
					borderStyle="solid"
					borderWidth="none"
					className={styles.inspectorTools}
					display="flex"
					flexWrap="wrap"
					gap="space.4"
					justifyContent={{ initial: 'flex-start', bp768: 'space-between' }}
					padding={{ initial: 'space.4', bp768: 'space.8' }}
				>
					<Box
						alignItems="center"
						display={{ initial: 'contents', bp768: 'flex' }}
						flexWrap="wrap"
						gap="space.8"
					>
						<div
							aria-label="Capture view"
							className={styles.segmented}
							data-full={!isRegion || undefined}
							data-motion={animateSegment || undefined}
							onTransitionEnd={(event) => {
								if (event.target === event.currentTarget && event.propertyName === 'transform')
									setAnimateSegment(false);
							}}
							role="group"
						>
							<Button
								aria-pressed={isRegion}
								className={styles.segment}
								isDisabled={!isRegionAvailable}
								onPress={(event) => changeMode('region', event.pointerType)}
								prominence="low"
								size="small"
							>
								Changed region
							</Button>
							<Button
								aria-pressed={!isRegion}
								className={styles.segment}
								onPress={(event) => changeMode('full', event.pointerType)}
								prominence="low"
								size="small"
							>
								Full capture
							</Button>
						</div>
						{capture.status === 'changed' ? (
							<Cluster
								aria-label="Comparison controls"
								flexWrap="nowrap"
								gap="space.4"
								role="group"
							>
								<Button
									aria-pressed={view.layout === 'compare'}
									className={styles.toggle}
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
									className={styles.toggle}
									onPress={() => onViewChange({ highlight: !view.highlight })}
									prominence="low"
									size="small"
								>
									Highlights
								</Button>
							</Cluster>
						) : null}
						{capture.status === 'changed' && view.mode === 'region' ? (
							<Cluster aria-label="Changed regions" flexWrap="nowrap" gap="space.4" role="group">
								<IconButton
									aria-label="Previous region"
									icon="chevronLeft"
									isDisabled={regions === undefined || activeRegion === 0}
									onPress={() => onViewChange({ activeRegion: activeRegion - 1 })}
									prominence="low"
									size="small"
								/>
								<Text
									aria-live="polite"
									className={styles.regionPosition}
									color="secondary"
									fontVariantNumeric="tabular-nums"
									textAlign="center"
									typography="caption"
								>
									{regionLabel}
								</Text>
								<IconButton
									aria-label="Next region"
									icon="chevronRight"
									isDisabled={regions === undefined || activeRegion >= regionCount - 1}
									onPress={() => onViewChange({ activeRegion: activeRegion + 1 })}
									prominence="low"
									size="small"
								/>
							</Cluster>
						) : null}
					</Box>
					<Cluster aria-label="Zoom" flexWrap="nowrap" gap="space.4" role="group">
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
					</Cluster>
				</Box>
				<ReviewImageStage
					baseUrl={baseUrl}
					capture={capture}
					onScaleChange={onScaleChange}
					onSplitChange={(split) => onViewChange({ split })}
					regions={regions}
					view={{ ...view, activeRegion }}
				/>
			</Box>
			<Cluster gap="space.8" marginBlockStart="space.12">
				<Cluster flexWrap="nowrap" gap="space.8">
					<CaptureStateMark isFlagged={isFlagged} state={state} />
					<Text color="secondary" fontWeight="label" typography="label">
						{captureStateLabel(state, isFlagged)}
					</Text>
				</Cluster>
				<Cluster gap="space.8" marginInlineStart="auto">
					<Button
						className={styles.flagAction}
						isDisabled={!capture.fingerprint}
						onPress={onFlag}
						size={size}
						startContent={<FlagIcon size="small" />}
						prominence={isFlagged ? 'standard' : 'low'}
					>
						{isFlagged ? 'Remove flag' : 'Flag for later'}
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
				</Cluster>
			</Cluster>
		</>
	);
}
