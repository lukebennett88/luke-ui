import { Box } from '@luke-ui/react/box';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { Link } from '@luke-ui/react/link';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { commitUrl, pullRequestUrl } from '../config.js';
import type { ReportSource } from '../report/report-source.js';
import type { Report } from '../report/schema.js';
import * as styles from './review-panel.css.js';
import * as reviewStyles from './review.css.js';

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
		<Grid
			alignItems="end"
			columns={{ initial: 'minmax(0, 1fr)', bp768: 'minmax(0, 1fr) auto' }}
			gap="space.16"
		>
			<Stack gap="space.8">
				<Text color="secondary" elementType="p" typography="label">
					<ReportTitle report={report} source={source} />
				</Text>
				<Heading
					className={reviewStyles.overviewTitle}
					id="review-heading"
					level={1}
					shouldDisableTrim
					tabIndex={-1}
					title={pullTitle}
					typography="heading2"
				>
					{pullTitle || 'Overview'}
				</Heading>
			</Stack>
			<Stack flexShrink="0" gap="space.8">
				{total > 0 ? (
					<Box
						aria-hidden="true"
						borderRadius="full"
						className={styles.overviewTrack}
						display="flex"
						overflow="hidden"
					>
						<span
							className={styles.overviewViewed}
							style={{ width: `${(viewed / total) * 100}%` }}
						/>
						<span
							className={styles.overviewFlagged}
							style={{ width: `${(flagged / total) * 100}%` }}
						/>
					</Box>
				) : null}
				<Text
					color="secondary"
					elementType="p"
					fontVariantNumeric="tabular-nums"
					typography="label"
				>
					{`${viewed + flagged} of ${total} reviewed`}
				</Text>
			</Stack>
		</Grid>
	);
}
