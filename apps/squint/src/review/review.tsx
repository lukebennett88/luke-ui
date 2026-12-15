import { Button } from '@luke-ui/react/button';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { IconButton } from '@luke-ui/react/icon-button';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { AppHeader } from '../app-header.js';
import { repository } from '../config.js';
import { hrefWithParams, useLocationSearch, useNavigateHref } from '../navigation/location.js';
import type { ReportSource } from '../report/report-source.js';
import type { Capture, Report } from '../report/schema.js';
import { Contents, ContentsIcon, ReviewFilters } from './contents.js';
import { captureLabel, findFrom, groupCaptures } from './examples.js';
import { useIsCompact, useIsDrawer } from './layout-hooks.js';
import * as overlays from './overlays.css.js';
import { ReviewHeading, sourceLabel } from './report-title.js';
import { ReviewInspector } from './review-inspector.js';
import { ReviewOverview } from './review-overview.js';
import { ReviewPanel, useReviewControls } from './review-panel.js';
import {
	DEFAULT_CAPTURE_VIEW,
	filterCaptures,
	parseReviewParams,
	reviewParamValues,
} from './review-params.js';
import type { ReviewParams } from './review-params.js';
import type { UndoState } from './review-state.js';
import * as styles from './review.css.js';
import { useSeen } from './seen-store.js';
import { ReviewShortcuts } from './shortcuts.js';
import { nextZoomForScale, useRegions } from './stage.js';
import { UndoToast } from './undo-toast.js';
import { usePullRequestReview } from './use-pull-request-review.js';
import { useReviewShortcuts } from './use-review-shortcuts.js';
import type { Shortcut } from './use-review-shortcuts.js';

type ReviewProps = { baseUrl: string; report: Report; source: ReportSource };
type ReviewDialog = 'contents' | 'filters' | 'review' | 'shortcuts';

/** A comparison overview and the inspector for a single capture. */
export function Review({ baseUrl, report, source }: ReviewProps) {
	const search = useLocationSearch();
	const navigate = useNavigateHref();
	const params = parseReviewParams(search);
	const { capture: captureId, hideViewed, query, status } = params;
	const { isFlagged, restoreSeen, setFlagged, setSeen, stateOf, storedFor } = useSeen();
	const reviewControls = useReviewControls();
	const pullRequestReview = usePullRequestReview(
		source.kind === 'pull-request' ? source.number : undefined,
	);
	const isCompact = useIsCompact();
	const isDrawer = useIsDrawer();
	const [dialog, setDialog] = useState<ReviewDialog>();
	const [isRailOpen, setRailOpen] = useState(true);
	const [undo, setUndo] = useState<UndoState>();
	const [announcement, setAnnouncement] = useState('');
	const [error, setError] = useState<string>();
	const [scale, setScale] = useState(1);
	const overviewScroll = useRef(0);
	const lastCapture = useRef(captureId);

	const allGroups = useMemo(() => groupCaptures(report.captures), [report.captures]);
	const allCaptures = allGroups.flatMap((group) => group.captures);
	const capture = allCaptures.find((item) => item.id === captureId);
	const groups = allGroups.flatMap((group) => {
		const matches = filterCaptures(group.captures, { query, status }).filter(
			(item) => !hideViewed || (stateOf(item) !== 'seen' && !isFlagged(item)),
		);
		return matches.length > 0 ? [{ ...group, captures: matches }] : [];
	});
	const visibleCaptures = groups.flatMap((group) => group.captures);
	const captures = capture && !visibleCaptures.includes(capture) ? allCaptures : visibleCaptures;
	const index = captures.findIndex((item) => item.id === capture?.id);
	const isPending = (item: Capture) => stateOf(item) !== 'seen' && !isFlagged(item);
	const next = capture
		? findFrom(
				visibleCaptures,
				visibleCaptures.indexOf(capture),
				(item) => item !== capture && isPending(item),
			)
		: undefined;
	const regions = useRegions(baseUrl, capture, true);
	const viewed = allCaptures.filter((item) => stateOf(item) === 'seen').length;
	const flags = allCaptures.filter(isFlagged).map((item) => ({
		id: item.id,
		label: `${captureLabel(item)} · ${allGroups.find((group) => group.captures.includes(item))?.label ?? item.component}`,
	}));
	const total = allCaptures.length;
	const hasFilters = hideViewed || query !== '' || status !== 'all';

	useLayoutEffect(() => {
		if (lastCapture.current === capture?.id) return;
		const previous = lastCapture.current;
		lastCapture.current = capture?.id;
		const row = capture ? null : document.getElementById(`capture-${previous}`);
		const heading = document.getElementById('review-heading');
		window.scrollTo({ behavior: 'instant', top: capture ? 0 : overviewScroll.current });
		(row ?? heading)?.focus({ preventScroll: true });
		if (!capture && row && !overviewScroll.current) row.scrollIntoView({ block: 'nearest' });
	}, [capture]);

	function hrefFor(patch: Partial<ReviewParams>) {
		return hrefWithParams(search, reviewParamValues({ ...params, ...patch }));
	}

	function changeParams(patch: Partial<ReviewParams>) {
		navigate(hrefFor(patch), { replace: true, resetScroll: false });
	}

	function hrefForCapture(item: Capture) {
		return hrefFor({ ...DEFAULT_CAPTURE_VIEW, capture: item.id });
	}

	const overviewHref = hrefFor({ capture: undefined });

	function openCapture(item: Capture) {
		if (!capture) overviewScroll.current = window.scrollY;
		setDialog(undefined);
		if (capture !== item) navigate(hrefForCapture(item), { resetScroll: false });
	}

	function openOverview() {
		setDialog(undefined);
		navigate(overviewHref, { resetScroll: false });
	}

	function stepCapture(offset: number) {
		const target = captures[index + offset];
		if (target) openCapture(target);
	}

	function advanceToUnreviewed() {
		const target = findFrom(visibleCaptures, visibleCaptures.indexOf(capture!), isPending);
		if (target) openCapture(target);
		else
			setAnnouncement(
				hasFilters ? 'No unreviewed captures match the filter.' : 'No unreviewed captures left.',
			);
	}

	function changeState(item: Capture, label: string, save: () => boolean) {
		const previous = storedFor([item]);
		if (!save()) {
			setError('Could not save the review action in this browser.');
			return false;
		}
		setError(undefined);
		const message = `${captureLabel(item)} ${label}`;
		setUndo({
			isHeld: false,
			offer: { href: hrefFor({}), label: message, previous },
		});
		setAnnouncement(`${message}.`);
		return true;
	}

	function toggleFlag() {
		if (!capture?.fingerprint) return;
		const flagged = isFlagged(capture);
		changeState(capture, flagged ? 'flag removed' : 'flagged', () => setFlagged(capture, !flagged));
	}

	function toggleViewed() {
		if (!capture?.fingerprint) return;
		const isViewed = stateOf(capture) === 'seen';
		const saved = changeState(capture, isViewed ? 'marked unviewed' : 'marked viewed', () =>
			setSeen(capture, !isViewed),
		);
		if (saved && !isViewed && next) openCapture(next);
	}

	function undoLast() {
		if (!undo) return;
		if (!restoreSeen(undo.offer.previous)) {
			setError('Could not undo the review action in this browser.');
			return;
		}
		setError(undefined);
		setAnnouncement(`Undid ${undo.offer.label}.`);
		const href = undo.offer.href;
		setUndo(undefined);
		navigate(href, { resetScroll: false });
	}

	function stepTheme(offset: number) {
		if (!capture) return;
		const theme = /-(paper|tactile|flat)-(light|dark)$/;
		if (!theme.test(capture.name)) return;
		const example = capture.name.replace(theme, '');
		const themes = captures.filter(
			(item) => item.component === capture.component && item.name.replace(theme, '') === example,
		);
		const target = themes[(themes.indexOf(capture) + offset + themes.length) % themes.length];
		if (target) openCapture(target);
	}

	function stepRegion(offset: number) {
		if (!regions?.length) return;
		const current =
			params.mode === 'region' ? Math.min(params.activeRegion, regions.length - 1) : -1;
		const activeRegion = current === -1 ? 0 : (current + offset + regions.length) % regions.length;
		changeParams({ activeRegion, highlight: true, mode: 'region' });
	}

	function toggleContents() {
		if (isDrawer) setDialog('contents');
		else setRailOpen(!isRailOpen);
	}

	const shortcuts: ReadonlyArray<Shortcut> = [
		{
			keys: { j: () => stepCapture(1), k: () => stepCapture(-1) },
			label: 'Next, previous capture',
		},
		{ keys: { '[': () => stepTheme(-1), ']': () => stepTheme(1) }, label: 'Previous, next theme' },
		{ keys: { v: toggleViewed }, label: 'Mark viewed and advance, or mark unviewed' },
		{ keys: { f: toggleFlag }, label: 'Toggle flag' },
		{ keys: { u: advanceToUnreviewed }, label: 'Next unreviewed' },
		{ keys: { z: undoLast }, label: 'Undo the last review action' },
		{ keys: { d: () => stepRegion(1), D: () => stepRegion(-1) }, label: 'Next, previous region' },
		{
			keys: {
				c: () => {
					if (capture?.status === 'changed')
						changeParams({ layout: params.layout === 'compare' ? 'split' : 'compare' });
				},
			},
			label: 'Toggle comparison wipe',
		},
		{
			keys: {
				h: () => {
					if (capture?.status === 'changed') changeParams({ highlight: !params.highlight });
				},
			},
			label: 'Show or hide highlights',
		},
		{
			display: '+ −',
			keys: { '+': () => zoom(1), '-': () => zoom(-1), '=': () => zoom(1) },
			label: 'Zoom in, out',
		},
		{
			keys: {
				'0': () => {
					if (capture) changeParams({ zoom: 'fit' });
				},
			},
			label: 'Fit image',
		},
		{
			display: 'Esc',
			keys: {
				Escape: () => {
					if (capture) openOverview();
				},
			},
			label: 'Back to overview',
		},
		{ keys: { t: toggleContents, '/': () => setDialog('filters') }, label: 'Contents, filters' },
		{ keys: { '?': () => setDialog('shortcuts') }, label: 'Keyboard shortcuts' },
	];
	useReviewShortcuts(shortcuts, dialog === undefined);

	function zoom(direction: -1 | 1) {
		if (capture) changeParams({ zoom: nextZoomForScale(params.zoom, direction, scale) });
	}

	const contents = (
		<Contents
			currentId={capture?.id}
			groups={groups}
			hrefForCapture={hrefForCapture}
			isFlagged={isFlagged}
			onFilters={() => setDialog('filters')}
			onOpen={openCapture}
			onOverview={openOverview}
			onShortcuts={() => setDialog('shortcuts')}
			overviewHref={overviewHref}
			stateOf={stateOf}
			total={total}
		/>
	);
	const reviewTitle =
		pullRequestReview?.pullReview.kind === 'loaded'
			? pullRequestReview.pullReview.title
			: undefined;

	return (
		<div className={styles.app}>
			<title>{`${capture ? captureLabel(capture) : 'Overview'} · ${sourceLabel(source)} · Squint`}</title>
			<AppHeader
				actions={
					<div className={styles.headerActions}>
						<IconButton
							aria-label={isDrawer || !isRailOpen ? 'Show contents' : 'Hide contents'}
							aria-pressed={isDrawer ? undefined : isRailOpen}
							icon={<ContentsIcon />}
							onPress={toggleContents}
							prominence="low"
							size="medium"
						/>
						{isDrawer ? (
							<IconButton
								aria-label="Filter captures"
								icon="search"
								onPress={() => setDialog('filters')}
								prominence="low"
								size="medium"
							/>
						) : null}
						<span className={styles.changeCount}>
							{total} {total === 1 ? 'change' : 'changes'}
						</span>
						<Button
							onPress={() => setDialog('review')}
							prominence="high"
							size="medium"
							startContent={<Icon name="check" size="small" />}
						>
							Review
						</Button>
					</div>
				}
				reportTitle={
					<span className={styles.repository}>
						<Icon name="bookOpen" size="small" />
						{repository.split('/').at(-1)}
					</span>
				}
			/>
			<div className={styles.layout} data-contents-open={!isDrawer && isRailOpen ? '' : undefined}>
				{!isDrawer && isRailOpen ? <aside className={styles.sidebar}>{contents}</aside> : null}
				<main className={styles.main}>
					{capture ? (
						<ReviewInspector
							baseUrl={baseUrl}
							capture={capture}
							count={captures.length}
							index={index}
							isCompact={isCompact}
							isFlagged={isFlagged(capture)}
							onFlag={toggleFlag}
							onOverview={openOverview}
							onScaleChange={setScale}
							onStep={stepCapture}
							onViewed={toggleViewed}
							onViewChange={changeParams}
							overviewHref={overviewHref}
							regions={regions}
							scale={scale}
							state={stateOf(capture)}
							view={params}
							willAdvance={next !== undefined && stateOf(capture) !== 'seen'}
						/>
					) : (
						<>
							<ReviewHeading
								flagged={flags.length}
								report={report}
								source={source}
								title={reviewTitle}
								total={total}
								viewed={viewed}
							/>
							{visibleCaptures.length ? (
								<ReviewOverview
									baseUrl={baseUrl}
									groups={groups}
									hrefForCapture={hrefForCapture}
									isFlagged={isFlagged}
									onOpen={openCapture}
									stateOf={stateOf}
								/>
							) : (
								<div className={styles.empty}>
									<span role="status">No captures match the filters.</span>
									<Button
										onPress={() => changeParams({ hideViewed: false, query: '', status: 'all' })}
									>
										Clear filters
									</Button>
								</div>
							)}
						</>
					)}
				</main>
			</div>
			<ModalOverlay
				className={overlays.drawerOverlay}
				isDismissable
				isOpen={isDrawer && dialog === 'contents'}
				onOpenChange={(isOpen) => {
					if (!isOpen) setDialog((current) => (current === 'contents' ? undefined : current));
				}}
			>
				<Modal className={overlays.drawer}>
					<Dialog aria-label="Review contents" className={styles.drawerContent}>
						{contents}
						<Button
							className={styles.modalClose}
							onPress={() => setDialog(undefined)}
							prominence="low"
						>
							Done
						</Button>
					</Dialog>
				</Modal>
			</ModalOverlay>
			<ModalOverlay
				className={styles.modalOverlay}
				isDismissable
				isOpen={dialog !== undefined && dialog !== 'contents'}
				onOpenChange={(isOpen) => {
					if (!isOpen) setDialog((current) => (current === 'contents' ? current : undefined));
				}}
			>
				<Modal className={styles.modal}>
					<Dialog
						aria-labelledby={dialog === 'review' ? 'review-panel-title' : 'review-dialog-title'}
						className={styles.modalDialog}
					>
						<IconButton
							aria-label="Close dialog"
							className={styles.modalClose}
							icon="close"
							onPress={() => setDialog(undefined)}
							prominence="low"
						/>
						{dialog === 'review' ? (
							<ReviewPanel
								controls={reviewControls}
								flags={flags}
								inDialog
								isCompact={isCompact}
								onFlagSelect={(id) => {
									const item = allCaptures.find((candidate) => candidate.id === id);
									if (item) openCapture(item);
								}}
								progress={{ total, viewed }}
								report={report}
								review={pullRequestReview}
							/>
						) : (
							<>
								<Heading id="review-dialog-title" level={2} typography="heading3">
									{dialog === 'filters' ? 'Filter captures' : 'Keyboard shortcuts'}
								</Heading>
								{dialog === 'filters' ? (
									<>
										<ReviewFilters
											hideViewed={hideViewed}
											onHideViewed={(value) => changeParams({ hideViewed: value })}
											onQuery={(value) => changeParams({ query: value })}
											onStatus={(value) => changeParams({ status: value })}
											query={query}
											status={status}
										/>
										<div aria-live="polite">
											{visibleCaptures.length}{' '}
											{visibleCaptures.length === 1 ? 'capture matches' : 'captures match'}
										</div>
									</>
								) : (
									<ReviewShortcuts shortcuts={shortcuts} />
								)}
							</>
						)}
					</Dialog>
				</Modal>
			</ModalOverlay>
			{undo ? (
				<UndoToast
					onDismiss={() => setUndo(undefined)}
					onHeldChange={(isHeld) =>
						setUndo((current) =>
							current?.isHeld === isHeld || !current ? current : { ...current, isHeld },
						)
					}
					onUndo={undoLast}
					undo={undo}
				/>
			) : null}
			{error ? (
				<div className={styles.reviewError} role="alert">
					<span>{error}</span>
					<IconButton
						aria-label="Dismiss error"
						icon="close"
						onPress={() => setError(undefined)}
						prominence="low"
						size="small"
					/>
				</div>
			) : null}
			<VisuallyHidden>
				<span aria-live="polite" role="status">
					{announcement}
				</span>
			</VisuallyHidden>
		</div>
	);
}
