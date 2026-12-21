import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Link } from '@luke-ui/react/link';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { use } from 'react';
import type { ReactNode } from 'react';
import { AppHeader } from '../app-header.js';
import { isLocalSourceAvailable } from '../config.js';
import { loadReport } from '../report/load-report.js';
import type { ReportResult } from '../report/load-report.js';
import type { ReportSource } from '../report/report-source.js';
import type { Report } from '../report/schema.js';
import { useIsCompact } from './layout-hooks.js';
import { ReportTitle, sourceLabel } from './report-title.js';
import { ReviewPanel } from './review-panel.js';
import { isReportCurrent } from './review-status.js';
import * as styles from './review.css.js';
import { Review } from './review.js';
import { usePullRequestReview } from './use-pull-request-review.js';

/**
 * Reviews one report. A report that cannot be loaded, or that has no differences, gets a message
 * instead, with the pull request's review status still in reach.
 */
export function ReviewPage({ source }: { source: ReportSource }) {
	const result = use(loadReport(source));

	if (result.status !== 'ready') {
		return (
			<MessagePage report={undefined} source={source} title={unavailableTitle(source)}>
				<Text color="secondary" elementType="p">
					{unavailableReason(source, result.status)}
				</Text>
				{source.kind === 'pull-request' && isLocalSourceAvailable ? (
					<Text elementType="p">
						<Link href="?source=local">Open the local comparison</Link>
					</Text>
				) : null}
			</MessagePage>
		);
	}
	if (result.report.captures.length === 0) {
		// With no captures to show, nothing changed, was added or was removed: only the unchanged count says anything.
		const { unchanged } = result.report.counts;
		return (
			<MessagePage report={result.report} source={source} title="No visual changes">
				<Text color="secondary" elementType="p">
					{unchangedText(unchanged)}
				</Text>
			</MessagePage>
		);
	}
	return <Review baseUrl={result.baseUrl} report={result.report} source={source} />;
}

type MessagePageProps = {
	children: ReactNode;
	report: Report | undefined;
	source: ReportSource;
	title: string;
};

function MessagePage({ children, report, source, title }: MessagePageProps) {
	const isCompact = useIsCompact();
	const review = usePullRequestReview(source.kind === 'pull-request' ? source.number : undefined);
	const loadedReview = review?.pullReview.kind === 'loaded' ? review.pullReview : undefined;
	const liveReview = loadedReview?.review ?? null;
	const isComparing = liveReview?.state === 'comparing';
	const isComparisonFailed = liveReview?.state === 'failed';
	const isComparisonSkipped = liveReview?.state === 'clean' && liveReview.baselineRunId === null;
	const meta = report?.meta;
	const isPreviousReport =
		meta !== undefined &&
		loadedReview !== undefined &&
		(meta.headSha !== loadedReview.headSha ||
			(liveReview !== null &&
				meta.runId === liveReview.runId &&
				meta.runAttempt < liveReview.runAttempt));
	const isOutdated =
		report !== undefined &&
		loadedReview !== undefined &&
		(isPreviousReport || (liveReview !== null && !isReportCurrent(report, liveReview)));
	const shouldReload = !isComparisonSkipped && (isComparing || isOutdated);
	const checkUrl =
		isComparisonFailed ||
		isComparisonSkipped ||
		(report === undefined && liveReview?.state === 'clean')
			? liveReview.checkUrl
			: undefined;
	const statusTitle = (() => {
		if (isComparing) return 'Comparing screenshots';
		if (isComparisonFailed) return 'Comparison failed';
		if (isComparisonSkipped) return 'Comparison skipped';
		if (isPreviousReport) return 'Report is out of date';
		if (isOutdated) return 'Report and check are out of sync';
		return title;
	})();
	const statusDescription = (() => {
		if (isComparing) return 'The latest report is still being prepared.';
		if (isComparisonFailed) return undefined;
		if (isComparisonSkipped) return 'This pull request did not require a screenshot comparison.';
		if (isPreviousReport && meta.headSha !== loadedReview.headSha) {
			return 'The pull request has a newer commit.';
		}
		if (isPreviousReport) return 'The comparison was run again.';
		return undefined;
	})();
	const checkAction = checkUrl ? (
		<Link
			appearance="button"
			endContent={<Icon name="externalLink" size="xsmall" />}
			href={checkUrl}
			prominence={isComparisonFailed ? 'high' : 'low'}
			target="_blank"
		>
			Check on GitHub
		</Link>
	) : null;
	return (
		<Box backgroundColor="surface.subdued" className={styles.app}>
			<title>{`${sourceLabel(source)} · Squint`}</title>
			<AppHeader
				actions={null}
				reportTitle={
					<Text color="secondary" elementType="div" lineClamp>
						<ReportTitle report={isPreviousReport ? undefined : report} source={source} />
					</Text>
				}
			/>
			<Box backgroundColor="surface.base" className={styles.messagePanel} elementType="main">
				<Stack
					className={styles.message}
					gap={{ initial: 'space.32', bp768: 'space.40' }}
					paddingBlock={{ initial: 'space.40', bp768: 'space.64' }}
					paddingInline={{ initial: 'space.12', bp768: 'space.24' }}
				>
					<Stack gap="space.24" paddingInline="space.4">
						<Stack gap="space.12" role="status">
							<Heading level={1} typography="heading2">
								{statusTitle}
							</Heading>
							{statusDescription ? (
								<Text color="secondary" elementType="p">
									{statusDescription}
								</Text>
							) : null}
							{!statusDescription && !isOutdated && !isComparisonFailed ? children : null}
							{isPreviousReport && report ? (
								<Text color="secondary" elementType="p" typography="label">
									{previousComparisonText(report.counts.unchanged)}
								</Text>
							) : null}
						</Stack>
						{shouldReload || checkUrl ? (
							<Cluster gap="space.12">
								{isComparisonFailed ? checkAction : null}
								{shouldReload ? (
									<Button
										onPress={() => window.location.reload()}
										prominence={isComparisonFailed ? 'low' : undefined}
									>
										Reload report
									</Button>
								) : null}
								{isComparisonFailed ? null : checkAction}
							</Cluster>
						) : null}
						{!shouldReload && !checkUrl && review && liveReview?.kind === 'review' ? (
							<Box paddingBlockStart="space.8">
								<ReviewPanel isCompact={isCompact} report={report} review={review} />
							</Box>
						) : null}
					</Stack>
					<Box paddingInline="space.4">
						<Text elementType="p">
							<Link href={window.location.pathname}>All open pull requests</Link>
						</Text>
					</Box>
				</Stack>
			</Box>
		</Box>
	);
}

function unchangedText(unchanged: number) {
	if (unchanged === 0) return 'The report has no captures.';
	if (unchanged === 1) return 'The one capture matches its baseline.';
	return `All ${unchanged} captures match their baselines.`;
}

function previousComparisonText(unchanged: number) {
	if (unchanged === 0) return 'The previous report had no captures.';
	if (unchanged === 1) return 'One capture matched its baseline in the previous comparison.';
	return `All ${unchanged} captures matched their baselines in the previous comparison.`;
}

type UnavailableStatus = Exclude<ReportResult['status'], 'ready'>;

function unavailableTitle(source: ReportSource) {
	return `No report for ${sourceLabel(source).toLowerCase()}`;
}

function unavailableReason(source: ReportSource, status: UnavailableStatus) {
	if (status === 'invalid') return 'The report was found but could not be read.';
	if (status === 'unconfigured') {
		return source.kind === 'local'
			? 'Only the development server serves local comparisons. Run pnpm run dev:squint to open one.'
			: 'Reports are not available in this build. Set VITE_VISUAL_REVIEW_DATA_URL_TEMPLATE to load them.';
	}
	return source.kind === 'local'
		? 'Run pnpm test:visual to write a comparison to .artifacts/visual-regression.'
		: 'The comparison may still be running, or the pull request may change only documentation.';
}
