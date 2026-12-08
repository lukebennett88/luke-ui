import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Link } from '@luke-ui/react/link';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import type { ReactNode } from 'react';
import { use, useState } from 'react';
import { AppHeader } from '../app-header.js';
import { isLocalSourceAvailable } from '../config.js';
import type { ReportResult } from '../report/load-report.js';
import { loadReport } from '../report/load-report.js';
import type { ReportSource } from '../report/report-source.js';
import type { Report } from '../report/schema.js';
import { useIsCompact } from './layout-hooks.js';
import { ReportTitle, sourceLabel } from './report-title.js';
import { ReviewTrigger } from './review-panel.js';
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
	const [isReviewOpen, setIsReviewOpen] = useState(false);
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
		if (isComparisonFailed) return 'Open the GitHub check for details.';
		if (isComparisonSkipped) return 'This pull request did not require a screenshot comparison.';
		if (isPreviousReport && meta.headSha !== loadedReview.headSha) {
			return 'The pull request has a newer commit.';
		}
		if (isPreviousReport) return 'The comparison was run again.';
		return undefined;
	})();
	return (
		<div className={styles.app}>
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
				<Box className={styles.message}>
					<Stack gap="space.16">
						<Stack gap="space.12" role="status">
							<Heading level={1} typography="heading3">
								{statusTitle}
							</Heading>
							{statusDescription ? (
								<Text color="secondary" elementType="p">
									{statusDescription}
								</Text>
							) : null}
							{!statusDescription && !isOutdated ? children : null}
							{isPreviousReport && report ? (
								<Text color="secondary" elementType="p" typography="label">
									{previousComparisonText(report.counts.unchanged)}
								</Text>
							) : null}
						</Stack>
						{shouldReload || checkUrl ? (
							<Cluster gap="space.12">
								{shouldReload ? (
									<Button onPress={() => window.location.reload()}>Reload report</Button>
								) : null}
								{checkUrl ? (
									<Link appearance="button" href={checkUrl} prominence="low" target="_blank">
										Check on GitHub
									</Link>
								) : null}
							</Cluster>
						) : null}
						{!shouldReload && !checkUrl && review && liveReview?.kind === 'review' ? (
							<Cluster gap="space.12">
								<ReviewTrigger
									isCompact={isCompact}
									isInline
									isOpen={isReviewOpen}
									onOpenChange={setIsReviewOpen}
									progress={undefined}
									report={report}
									review={review}
								/>
							</Cluster>
						) : null}
						<Text elementType="p">
							<Link href={window.location.pathname}>All open pull requests</Link>
						</Text>
					</Stack>
				</Box>
			</Box>
		</div>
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
