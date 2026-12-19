import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Dialog } from '@luke-ui/react/dialog';
import { Grid } from '@luke-ui/react/grid';
import { Icon } from '@luke-ui/react/icon';
import { IconButton } from '@luke-ui/react/icon-button';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Dialog as AriaDialog, Modal, ModalOverlay } from 'react-aria-components';
import { AppHeader } from '../app-header.js';
import { hrefWithParams, useLocationSearch, useNavigateHref } from '../navigation/location.js';
import type { ReportSource } from '../report/report-source.js';
import type { Capture, Report } from '../report/schema.js';
import { appVars } from '../styles/app-tokens.css.js';
import { Contents, ContentsIcon, ReviewFilters } from './contents.js';
import { captureLabel, findFrom, groupCaptures } from './examples.js';
import { useIsCompact, useIsDrawer } from './layout-hooks.js';
import * as overlays from './overlays.css.js';
import { ReviewHeading, sourceLabel } from './report-title.js';
import { ReviewInspector } from './review-inspector.js';
import { ReviewOverview } from './review-overview.js';
import { REVIEW_SECTION_ID, ReviewPanel } from './review-panel.js';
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
const FILTER_INPUT_ID = 'review-capture-search';
const THEME_SUFFIX_PATTERN = /-(paper|tactile|flat)-(light|dark)$/;

/** A comparison overview and the inspector for a single capture. */
export function Review({ baseUrl, report, source }: ReviewProps) {
	const search = useLocationSearch();
	const navigate = useNavigateHref();
	const params = parseReviewParams(search);
	const { capture: captureId, hideViewed, query, status } = params;
	const { isFlagged, restoreSeen, setFlagged, setSeen, stateOf, storedFor } = useSeen();
	const pullRequestReview = usePullRequestReview(
		source.kind === 'pull-request' ? source.number : undefined,
	);
	const isCompact = useIsCompact();
	const isDrawer = useIsDrawer();
	const [drawer, setDrawer] = useState<'contents' | 'search'>();
	const [isShortcutsOpen, setShortcutsOpen] = useState(false);
	const [isRailOpen, setRailOpen] = useState(true);
	const focusRailSearch = useRef(false);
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

	useLayoutEffect(() => {
		if (!isRailOpen || !focusRailSearch.current) return;
		focusRailSearch.current = false;
		document.getElementById(FILTER_INPUT_ID)?.focus();
	}, [isRailOpen]);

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
		setDrawer(undefined);
		if (capture !== item) navigate(hrefForCapture(item), { resetScroll: false });
		else {
			window.scrollTo({ behavior: 'instant', top: 0 });
			document.getElementById('review-heading')?.focus({ preventScroll: true });
		}
	}

	function openOverview() {
		setDrawer(undefined);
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
		if (!THEME_SUFFIX_PATTERN.test(capture.name)) return;
		const example = capture.name.replace(THEME_SUFFIX_PATTERN, '');
		const themes = captures.filter(
			(item) =>
				item.component === capture.component &&
				item.name.replace(THEME_SUFFIX_PATTERN, '') === example,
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
		if (isDrawer) setDrawer('contents');
		else setRailOpen(!isRailOpen);
	}

	function openFilters() {
		const input = document.getElementById(FILTER_INPUT_ID);
		if (input) input.focus();
		else if (isDrawer) setDrawer('search');
		else {
			focusRailSearch.current = true;
			setRailOpen(true);
		}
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
		{ keys: { t: toggleContents }, label: 'Show or hide contents' },
		{ keys: { '/': openFilters }, label: 'Search captures' },
		{ keys: { '?': () => setShortcutsOpen(true) }, label: 'Keyboard shortcuts' },
	];
	useReviewShortcuts(shortcuts, !isShortcutsOpen && !(isDrawer && drawer));

	function zoom(direction: -1 | 1) {
		if (capture) changeParams({ zoom: nextZoomForScale(params.zoom, direction, scale) });
	}

	const contents = (
		<Contents
			currentId={capture?.id}
			groups={groups}
			hrefForCapture={hrefForCapture}
			isFlagged={isFlagged}
			onClose={isDrawer ? () => setDrawer(undefined) : undefined}
			onOpen={openCapture}
			onOverview={openOverview}
			onShortcuts={() => setShortcutsOpen(true)}
			overviewHref={overviewHref}
			stateOf={stateOf}
			total={total}
		>
			<ReviewFilters
				// The search shortcut explicitly asks to focus this field.
				// oxlint-disable-next-line jsx-a11y/no-autofocus
				autoFocus={isDrawer && drawer === 'search'}
				hasStatuses={allCaptures.some((item) => item.status !== 'changed')}
				hideViewed={hideViewed}
				id={FILTER_INPUT_ID}
				onHideViewed={(value) => changeParams({ hideViewed: value })}
				onQuery={(value) => changeParams({ query: value })}
				onStatus={(value) => changeParams({ status: value })}
				query={query}
				status={status}
			/>
		</Contents>
	);
	const reviewTitle =
		pullRequestReview?.pullReview.kind === 'loaded'
			? pullRequestReview.pullReview.title
			: undefined;

	return (
		<Box backgroundColor="surface.subdued" className={styles.app}>
			<title>{`${capture ? captureLabel(capture) : 'Overview'} · ${sourceLabel(source)} · Squint`}</title>
			<AppHeader
				actions={
					<Button
						className={styles.reviewButton}
						onPress={revealReviewPanel}
						prominence="high"
						size="medium"
						startContent={<Icon name="check" size="small" />}
					>
						Review
					</Button>
				}
			>
				<IconButton
					aria-haspopup={isDrawer ? 'dialog' : undefined}
					aria-label={isDrawer || !isRailOpen ? 'Show contents' : 'Hide contents'}
					aria-pressed={isDrawer ? undefined : isRailOpen}
					icon={<ContentsIcon />}
					onPress={toggleContents}
					prominence="low"
					size="medium"
				/>
			</AppHeader>
			<Grid
				columns={!isDrawer && isRailOpen ? '17rem minmax(0, 1fr)' : 1}
				style={{ minBlockSize: `calc(100dvh - ${appVars.topBarHeight})` }}
			>
				{!isDrawer && isRailOpen ? (
					<Box
						alignSelf="flex-start"
						backgroundColor="surface.subdued"
						elementType="aside"
						minInlineSize="0"
						position="sticky"
						style={{
							blockSize: `calc(100dvh - ${appVars.topBarHeight})`,
							insetBlockStart: appVars.topBarHeight,
						}}
					>
						{contents}
					</Box>
				) : null}
				<Box
					backgroundColor="surface.base"
					borderRadius="surface"
					className={styles.main}
					elementType="main"
					inlineSize="100%"
					minInlineSize="0"
				>
					{capture ? (
						<ReviewInspector
							baseUrl={baseUrl}
							capture={capture}
							isCompact={isCompact}
							isFlagged={isFlagged(capture)}
							onFlag={toggleFlag}
							onOverview={openOverview}
							onScaleChange={setScale}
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
								<Stack alignItems="center" gap="space.12" paddingBlock="space.48">
									<Text color="secondary" role="status" textAlign="center" typography="label">
										No captures match the filters.
									</Text>
									<Button
										onPress={() => changeParams({ hideViewed: false, query: '', status: 'all' })}
									>
										Clear filters
									</Button>
								</Stack>
							)}
						</>
					)}
					<Box paddingBlockStart="space.32">
						<ReviewPanel
							flags={flags}
							isCompact={isCompact}
							onFlagSelect={(id) => {
								const item = allCaptures.find((candidate) => candidate.id === id);
								if (item) openCapture(item);
							}}
							report={report}
							progress={{ total, viewed }}
							review={pullRequestReview}
						/>
					</Box>
				</Box>
			</Grid>
			<ModalOverlay
				className={overlays.drawerOverlay}
				isDismissable
				isOpen={isDrawer && drawer !== undefined}
				onOpenChange={(isOpen) => {
					if (!isOpen) setDrawer(undefined);
				}}
			>
				<Modal className={overlays.drawer}>
					<Box
						backgroundColor="surface.raised"
						blockSize="100%"
						display="flex"
						flexDirection="column"
						minBlockSize="0"
						renderRoot={(domProps) => <AriaDialog {...domProps} aria-label="Review contents" />}
					>
						{contents}
					</Box>
				</Modal>
			</ModalOverlay>
			<Dialog
				isDismissable
				isOpen={isShortcutsOpen}
				onOpenChange={setShortcutsOpen}
				showCloseButton
				title="Keyboard shortcuts"
			>
				<ReviewShortcuts shortcuts={shortcuts} />
			</Dialog>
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
				<Box
					alignItems="center"
					backgroundColor="surface.raised"
					borderColor="control"
					borderRadius="surface"
					borderStyle="solid"
					borderWidth="thin"
					boxShadow="floating"
					className={styles.reviewError}
					display="flex"
					gap="space.8"
					insetInlineEnd="space.16"
					padding="space.8"
					position="fixed"
					role="alert"
				>
					<Text typography="label">{error}</Text>
					<IconButton
						aria-label="Dismiss error"
						icon="close"
						onPress={() => setError(undefined)}
						prominence="low"
						size="small"
					/>
				</Box>
			) : null}
			<VisuallyHidden>
				<span aria-live="polite" role="status">
					{announcement}
				</span>
			</VisuallyHidden>
		</Box>
	);
}

function revealReviewPanel() {
	const section = document.getElementById(REVIEW_SECTION_ID);
	section?.focus({ preventScroll: true });
	section?.scrollIntoView({ block: 'start' });
}
