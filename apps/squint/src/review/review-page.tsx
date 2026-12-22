import { Box } from '@luke-ui/react/box';
import { Heading } from '@luke-ui/react/heading';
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
import { ReportTitle, sourceLabel } from './report-title.js';
import * as styles from './review.css.js';
import { Review } from './review.js';

/**
 * Reviews one report. A report that cannot be loaded, or that has no differences, gets a message
 * instead.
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
	return (
		<Box backgroundColor="surface.subdued" className={styles.app}>
			<title>{`${sourceLabel(source)} · Squint`}</title>
			<AppHeader
				actions={null}
				reportTitle={
					<Text color="secondary" elementType="div" lineClamp>
						<ReportTitle report={report} source={source} />
					</Text>
				}
			/>
			<Box backgroundColor="surface.base" className={styles.messagePanel} elementType="main">
				<Stack
					className={styles.message}
					gap={{ initial: 'space.32', bp768: 'space.40' }}
					paddingBlock={{ initial: 'space.40', bp768: 'space.64' }}
					paddingInline={{ initial: 'space.16', bp768: 'space.32' }}
				>
					<Stack gap="space.12" role="status">
						<Heading level={1} typography="heading2">
							{title}
						</Heading>
						{children}
					</Stack>
					<Text elementType="p">
						<Link href={window.location.pathname}>Open another report</Link>
					</Text>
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
