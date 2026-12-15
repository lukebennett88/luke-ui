import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Link } from '@luke-ui/react/link';
import { LoadingSpinner } from '@luke-ui/react/loading-spinner';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { useReducer, useRef } from 'react';
import type { SubmitEvent } from 'react';
import { Label, Text as FieldText, TextArea, TextField } from 'react-aria-components';
import { loginHref, postDecision, postLogout } from '../api/review-api.js';
import type { Decision, Review } from '../api/review-api.js';
import { pullRequestUrl } from '../config.js';
import type { Report } from '../report/schema.js';
import * as styles from './review-panel.css.js';
import {
	DECISION_ERROR_MESSAGES,
	decisionErrorMessage,
	finalRefusal,
	isReportCurrent,
	REVIEW_STATUSES,
	reviewStatusText,
} from './review-status.js';
import type { FinalRefusal } from './review-status.js';
import * as reviewStyles from './review.css.js';
import type { PullRequestReview } from './use-pull-request-review.js';

const MAX_NOTE_LENGTH = 500;
const NO_FLAGS: ReadonlyArray<{ id: string; label: string }> = [];

const REVIEW_SECTION_ID = 'pull-request-review';

type ReviewPanelProps = {
	controls?: ReturnType<typeof useReviewControls>;
	flags?: ReadonlyArray<{ id: string; label: string }>;
	inDialog?: boolean;
	isCompact: boolean;
	onFlagSelect?: (captureId: string) => void;
	/** Viewed and total captures. Never a condition for decisions. */
	progress?: { total: number; viewed: number };
	report: Report | undefined;
	review: PullRequestReview | undefined;
};

export function useReviewControls() {
	const [state, dispatch] = useReducer(controlsReducer, INITIAL_CONTROLS_STATE);
	const inFlightRef = useRef(false);

	function start(pending: Decision | 'sign-out') {
		if (inFlightRef.current || state.pending !== undefined) return false;
		inFlightRef.current = true;
		dispatch({ pending, type: 'started' });
		return true;
	}

	function finish(action: Extract<ControlsAction, { type: 'decided' | 'settled' }>) {
		dispatch(action);
		inFlightRef.current = false;
	}

	return { dispatch, finish, start, state };
}

/** Capture progress and the pull request's visual review check. */
export function ReviewPanel({
	controls,
	flags = NO_FLAGS,
	inDialog = false,
	isCompact,
	onFlagSelect,
	progress,
	report,
	review,
}: ReviewPanelProps) {
	const localControls = useReviewControls();
	const pullReview = review?.pullReview;
	const currentReview = pullReview?.kind === 'loaded' ? pullReview.review : null;
	let checkLabel = 'Checks on GitHub';
	if (currentReview)
		checkLabel = isCompact ? 'View check on GitHub' : 'Visual review check on GitHub';
	const comparisonCounts = report
		? (['changed', 'added', 'removed', 'unchanged'] as const)
				.filter((status) => report.counts[status] > 0)
				.map((status) => `${report.counts[status]} ${status}`)
				.join(' · ')
		: '';
	return (
		<Stack
			aria-labelledby="review-panel-title"
			className={styles.panel}
			data-in-dialog={inDialog || undefined}
			data-review-panel
			elementType="section"
			gap={inDialog ? 'space.12' : 'space.24'}
			id={REVIEW_SECTION_ID}
			tabIndex={-1}
		>
			<Cluster className={styles.header} gap="space.12" justifyContent="space-between">
				<Heading id="review-panel-title" level={2} typography="heading3">
					Review summary
				</Heading>
				{review ? (
					<Link
						appearance="button"
						endContent={<Icon name="externalLink" size="xsmall" />}
						href={currentReview?.checkUrl ?? `${pullRequestUrl(review.number)}/checks`}
						prominence="low"
						size={isCompact ? 'medium' : 'small'}
						target="_blank"
					>
						{checkLabel}
					</Link>
				) : null}
			</Cluster>
			{progress ? (
				<Stack gap="space.12">
					<Stack gap="space.4">
						<p className={styles.statusLine}>
							{`${progress.viewed + flags.length} of ${progress.total} ${progress.total === 1 ? 'capture' : 'captures'} reviewed${inDialog && flags.length ? ` · ${flags.length} flagged` : ''}`}
						</p>
						{comparisonCounts ? <p className={styles.statusLine}>{comparisonCounts}</p> : null}
					</Stack>
					{flags.length > 0 && onFlagSelect ? (
						<Stack
							aria-label="Flagged captures"
							className={styles.notes}
							elementType="ul"
							gap="space.4"
						>
							{flags.map((flag) => (
								<li key={flag.id}>
									<Button
										aria-label={`Inspect ${flag.label}`}
										className={styles.flagButton}
										onPress={() => onFlagSelect(flag.id)}
										prominence="low"
									>
										<span className={styles.flagLabel} title={flag.label}>
											{flag.label}
										</span>
									</Button>
								</li>
							))}
						</Stack>
					) : null}
					{!inDialog || flags.length > 0 ? (
						<p className={styles.statusLine}>
							{inDialog
								? 'Flags stay in this browser.'
								: 'Viewed captures and flags stay in this browser.'}
						</p>
					) : null}
				</Stack>
			) : null}
			{pullReview?.kind === 'loading' ? (
				<LoadingSpinner aria-label="Loading the review check" />
			) : null}
			{pullReview?.kind === 'unavailable' || pullReview?.kind === 'failed' ? (
				<p className={styles.statusLine}>
					{pullReview.kind === 'unavailable'
						? "Couldn't reach the review service. Open the checks on GitHub."
						: "Couldn't load the review check. Reload the report to try again."}
				</p>
			) : null}
			{review && pullReview?.kind === 'loaded' ? (
				<ReviewControls
					controls={controls ?? localControls}
					inDialog={inDialog}
					report={report}
					review={pullReview.review}
					reviewState={review}
				/>
			) : null}
		</Stack>
	);
}

type ReviewControlsProps = {
	controls: ReturnType<typeof useReviewControls>;
	inDialog: boolean;
	report: Report | undefined;
	review: Review | null;
	reviewState: PullRequestReview;
};

function ReviewControls(props: ReviewControlsProps) {
	const { controls, inDialog, report, review, reviewState } = props;
	const { number, onReview, refreshSession, session } = reviewState;
	const { dispatch, finish, start, state } = controls;
	const { announcement, note, noteError, pending, refusal } = state;
	const noteRef = useRef<HTMLTextAreaElement>(null);

	const isCurrent = review ? isReportCurrent(report, review) && refusal !== 'stale' : false;
	const user = session.kind === 'ok' ? session.data : undefined;
	// A reviewer sees the decisions whenever there is something to decide, but can only make one on
	// the comparison the review describes.
	const isReviewer = review?.kind === 'review' && user?.user !== null && user?.canReview === true;
	const canDecide =
		isReviewer &&
		isCurrent &&
		refusal === undefined &&
		(review.state === 'needs-review' ||
			review.state === 'approved' ||
			review.state === 'changes-requested');

	async function decide(decision: Decision) {
		if (!review || !canDecide || pending !== undefined) return;
		const trimmed = note.trim();
		if (decision === 'request-changes' && trimmed === '') {
			dispatch({ message: 'Say what needs to change.', type: 'noteRejected' });
			noteRef.current?.focus();
			return;
		}
		if (!start(decision)) return;
		const result = await postDecision(number, {
			decision,
			headSha: review.headSha,
			note: trimmed === '' ? undefined : trimmed,
			runAttempt: review.runAttempt,
			runId: review.runId,
		});
		if (result.kind === 'ok') {
			onReview(result.data.review);
			finish({
				announcement: `${reviewStatusText(result.data.review)}. The visual review check was updated on GitHub.`,
				type: 'decided',
			});
			return;
		}
		finish({
			announcement: decisionErrorMessage(result),
			refusal: result.kind === 'error' ? finalRefusal(result.code) : undefined,
			type: 'settled',
		});
		if (result.kind !== 'error') return;
		// The session or the account's access changed, so show what it is now.
		if (result.status === 401 || result.code === 'forbidden') refreshSession();
	}

	function submit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		void decide('request-changes');
	}

	async function signOut() {
		if (!start('sign-out')) return;
		const isSignedOut = await postLogout();
		finish({
			announcement: isSignedOut ? 'Signed out.' : "Couldn't sign out. Try again.",
			refusal: undefined,
			type: 'settled',
		});
		if (isSignedOut) refreshSession();
	}

	const isBusy = pending !== undefined;
	const returnPath = `${window.location.pathname}${window.location.search}`;
	const notes = reviewNotes({ isCurrent, refusal, report, review, session }).filter(
		(text) => text !== announcement,
	);

	return (
		<>
			<Stack alignItems="start" gap="space.8">
				<p className={styles.statusLine}>
					{'GitHub check · '}
					<Text
						color={review ? REVIEW_STATUSES[review.state].tone : 'secondary'}
						fontWeight="label"
					>
						{reviewStatusText(review)}
					</Text>
				</p>
				{notes.length > 0 ? (
					<Stack className={styles.notes} elementType="ul" gap="space.4">
						{notes.map((text) => (
							<li className={styles.statusLine} key={text}>
								{text}
							</li>
						))}
					</Stack>
				) : null}
			</Stack>
			{session.kind === 'loading' ? <LoadingSpinner aria-label="Checking sign-in status" /> : null}
			{isReviewer ? (
				<Box
					className={styles.controlsForm}
					display="grid"
					gap="space.16"
					renderRoot={(domProps) => <form {...domProps} noValidate onSubmit={submit} />}
				>
					{inDialog ? null : (
						<p className={styles.statusLine}>Squint sends your decision and any note to GitHub.</p>
					)}
					<TextField
						className={styles.note}
						isDisabled={!canDecide || isBusy}
						isInvalid={noteError !== undefined}
						maxLength={MAX_NOTE_LENGTH}
						onChange={(value) => dispatch({ note: value, type: 'noteChanged' })}
						value={note}
					>
						<Label className={styles.noteLabel}>Review note</Label>
						<FieldText className={styles.noteHint} slot="description">
							{inDialog
								? 'Required to request changes. Sent to GitHub.'
								: 'A note is required to request changes.'}
						</FieldText>
						<TextArea className={styles.textArea} ref={noteRef} />
						<Box
							className={styles.noteMeta}
							display="flex"
							gap="space.8"
							justifyContent="space-between"
						>
							<span className={styles.error} role={noteError ? 'alert' : undefined}>
								{noteError ?? ''}
							</span>
							<span className={reviewStyles.numeric}>{`${note.length}/${MAX_NOTE_LENGTH}`}</span>
						</Box>
					</TextField>
					<Box
						alignItems="center"
						className={styles.actions}
						display="flex"
						flexWrap="wrap"
						gap="space.8"
					>
						<Button
							isDisabled={!canDecide || (isBusy && pending !== 'approve')}
							isPending={pending === 'approve'}
							onPress={() => void decide('approve')}
							prominence="high"
							size="medium"
						>
							Approve
						</Button>
						<Button
							isDisabled={!canDecide || (isBusy && pending !== 'request-changes')}
							isPending={pending === 'request-changes'}
							size="medium"
							type="submit"
						>
							Request changes
						</Button>
						{report && !isCurrent ? (
							<Button onPress={() => window.location.reload()} prominence="low" size="medium">
								Reload report
							</Button>
						) : null}
					</Box>
				</Box>
			) : null}
			{user?.user ? (
				<p className={styles.statusLine}>
					{`Signed in as @${user.user.login}. `}
					<Button
						isDisabled={isBusy && pending !== 'sign-out'}
						isPending={pending === 'sign-out'}
						onPress={() => void signOut()}
						prominence="low"
						size="small"
					>
						Sign out
					</Button>
				</p>
			) : null}
			{user?.user === null ? (
				<Stack alignItems="start" gap="space.12">
					<Link appearance="button" href={loginHref(returnPath)} prominence="high" size="medium">
						Sign in with GitHub
					</Link>
					<Text color="secondary" elementType="p" typography="label">
						You need write access to approve or request changes.
					</Text>
				</Stack>
			) : null}
			<p aria-live="polite" className={styles.announcement} role="status">
				{announcement}
			</p>
		</>
	);
}

/** A decision or sign-out in flight, its outcome, and the note a decision sends. */
type ControlsState = {
	announcement: string;
	note: string;
	noteError: string | undefined;
	pending: Decision | 'sign-out' | undefined;
	/** Why the backend refused a decision that no retry on this report can make. */
	refusal: FinalRefusal | undefined;
};

type ControlsAction =
	| { note: string; type: 'noteChanged' }
	| { message: string; type: 'noteRejected' }
	| { pending: Decision | 'sign-out'; type: 'started' }
	/** A decision is saved, so its note is sent and cleared. */
	| { announcement: string; type: 'decided' }
	/** A decision failed, or a sign-out finished either way. */
	| { announcement: string; refusal: FinalRefusal | undefined; type: 'settled' };

const INITIAL_CONTROLS_STATE: ControlsState = {
	announcement: '',
	note: '',
	noteError: undefined,
	pending: undefined,
	refusal: undefined,
};

function controlsReducer(state: ControlsState, action: ControlsAction): ControlsState {
	switch (action.type) {
		case 'noteChanged':
			return { ...state, note: action.note, noteError: undefined };
		case 'noteRejected':
			return { ...state, noteError: action.message };
		case 'started':
			return { ...state, announcement: '', pending: action.pending };
		case 'decided':
			return { ...state, announcement: action.announcement, note: '', pending: undefined };
		case 'settled':
			return {
				...state,
				announcement: action.announcement,
				pending: undefined,
				refusal: state.refusal ?? action.refusal,
			};
	}
}

/** Why the decisions are limited or off, in the reviewer's terms. */
function reviewNotes({
	isCurrent,
	refusal,
	report,
	review,
	session,
}: {
	isCurrent: boolean;
	refusal: FinalRefusal | undefined;
	report: Report | undefined;
	review: Review | null;
	session: PullRequestReview['session'];
}): Array<string> {
	const notes: Array<string> = [];
	if (!review) {
		notes.push('Run the visual regression workflow on this pull request or push a new commit.');
	} else if (review.kind === 'failed') {
		notes.push('Re-run the visual regression workflow on GitHub.');
	} else if (review.kind === 'pending') {
		notes.push('Reload the report when the comparison finishes.');
	}
	if (review?.kind === 'review' && review.reasons.includes('infrastructure')) {
		notes.push('This pull request changes visual testing infrastructure.');
	}
	if (review?.kind === 'review' && !report) {
		notes.push("The report isn't ready. Open the visual review check on GitHub for details.");
	} else if (report && review && review.kind !== 'failed' && !isCurrent) {
		notes.push('This report is out of date. Reload the report to get the latest comparison.');
	} else if (refusal) {
		notes.push(DECISION_ERROR_MESSAGES[refusal]);
	}
	if (review?.kind === 'review' && session.kind === 'ok' && session.data.user) {
		if (!session.data.canReview) notes.push(DECISION_ERROR_MESSAGES.forbidden);
	}
	if (session.kind !== 'ok' && session.kind !== 'loading' && review?.kind === 'review') {
		notes.push("Couldn't check your sign-in. Reload the report to try again.");
	}
	return notes;
}
