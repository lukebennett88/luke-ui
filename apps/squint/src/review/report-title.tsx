import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Link } from '@luke-ui/react/link';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { commitUrl, pullRequestUrl } from '../config.js';
import type { ReportSource } from '../report/report-source.js';
import type { Report } from '../report/schema.js';
import * as styles from './review-panel.css.js';

/** `Pull request #12` or `Local comparison`. */
export function sourceLabel(source: ReportSource): string {
	return source.kind === 'local' ? 'Local comparison' : `Pull request #${source.number}`;
}

/** The report's source and commit, each linked to GitHub. */
export function ReportTitle({
	report,
	source,
}: {
	report: Report | undefined;
	source: ReportSource;
}) {
	return (
		<>
			{source.kind === 'pull-request' ? (
				<Link href={pullRequestUrl(source.number)} target="_blank">
					{sourceLabel(source)}
				</Link>
			) : (
				sourceLabel(source)
			)}
			{report?.meta ? (
				<>
					{' at '}
					<Link href={commitUrl(report.meta.headSha)} target="_blank">
						{report.meta.headSha.slice(0, 7)}
					</Link>
				</>
			) : null}
		</>
	);
}

export function ReviewHeading({
	flagged = 0,
	report,
	source,
	title,
	total,
	viewed,
}: {
	flagged?: number;
	report: Report;
	source: ReportSource;
	title?: string;
	total: number;
	viewed: number;
}) {
	const pullTitle = source.kind === 'pull-request' ? title?.trim() : undefined;
	return (
		<Cluster alignItems="end" gap="space.16" justifyContent="space-between">
			<Stack gap="space.8">
				{pullTitle ? (
					<Text color="secondary" elementType="p" typography="label">
						<ReportTitle report={report} source={source} />
					</Text>
				) : null}
				<Heading
					className={styles.overviewTitle}
					id="review-heading"
					level={1}
					shouldDisableTrim
					tabIndex={-1}
					typography="heading2"
				>
					{pullTitle || <ReportTitle report={report} source={source} />}
				</Heading>
			</Stack>
			<Stack className={styles.overviewProgress} gap="space.8">
				{total > 0 ? (
					<div aria-hidden="true" className={styles.overviewTrack}>
						<span
							className={styles.overviewViewed}
							style={{ width: `${(viewed / total) * 100}%` }}
						/>
						<span
							className={styles.overviewFlagged}
							style={{ width: `${(flagged / total) * 100}%` }}
						/>
					</div>
				) : null}
				<Text color="secondary" elementType="p" typography="label">
					{`${viewed + flagged} of ${total} reviewed`}
				</Text>
			</Stack>
		</Cluster>
	);
}
