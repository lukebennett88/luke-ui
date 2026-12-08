import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Link } from '@luke-ui/react/link';
import { LoadingSpinner } from '@luke-ui/react/loading-spinner';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import type { SubmitEvent } from 'react';
import { useReducer, useRef } from 'react';
import { Label, TextArea, TextField } from 'react-aria-components';
import type { Decision, Review } from '../api/review-api.js';
import { loginHref, postDecision, postLogout } from '../api/review-api.js';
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

export const REVIEW_SECTION_ID = 'pull-request-review';

type ReviewPanelProps = {
	isCompact: boolean;
	/** Viewed and total captures. Never a condition for decisions. */
	progress?: { total: number; viewed: number };
	report: Report | undefined;
	review: PullRequestReview;
};

/** The pull request's review status, access and decisions. */
export function ReviewPanel({ isCompact, progress, report, review }: ReviewPanelProps) {
	const { number, pullReview } = review;
	const currentReview = pullReview.kind === 'loaded' ? pullReview.review : null;
	return (
		<Stack
			aria-labelledby="review-panel-title"
			className={styles.panel}
			data-review-panel
			elementType="section"
			gap="space.24"
			id={REVIEW_SECTION_ID}
			tabIndex={-1}
		>
			<Cluster className={styles.header} gap="space.12" justifyContent="space-between">
				<Heading id="review-panel-title" level={2} typography="heading3">
					Review
				</Heading>
				<Link
					appearance="button"
					endContent={<Icon name="externalLink" size="xsmall" />}
					href={currentReview?.checkUrl ?? `${pullRequestUrl(number)}/checks`}
					prominence="low"
					size={isCompact ? 'medium' : 'small'}
					target="_blank"
				>
					{currentReview ? 'Check on GitHub' : 'Checks on GitHub'}
				</Link>
			</Cluster>
			{pullReview.kind === 'loading' ? <LoadingSpinner aria-label="Loading the review" /> : null}
			{pullReview.kind === 'unavailable' || pullReview.kind === 'failed' ? (
				<p className={styles.statusLine}>
					{pullReview.kind === 'unavailable'
						? 'Review actions are only available on the deployed app.'
						: 'The review status could not be loaded.'}
				</p>
			) : null}
			{pullReview.kind === 'loaded' ? (
				<ReviewControls
					progress={progress}
					report={report}
					review={pullReview.review}
					reviewState={review}
				/>
			) : null}
		</Stack>
	);
}

type ReviewControlsProps = {
	progress: { total: number; viewed: number } | undefined;
	report: Report | undefined;
	review: Review | null;
	reviewState: PullRequestReview;
};

function ReviewControls(props: ReviewControlsProps) {
	const { progress, report, review, reviewState } = props;
	const { number, onReview, refreshSession, session } = reviewState;
	const [{ announcement, note, noteError, pending, refusal }, dispatch] = useReducer(
		controlsReducer,
		INITIAL_CONTROLS_STATE,
	);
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
		dispatch({ pending: decision, type: 'started' });
		const result = await postDecision(number, {
			decision,
			headSha: review.headSha,
			note: trimmed === '' ? undefined : trimmed,
			runAttempt: review.runAttempt,
			runId: review.runId,
		});
		if (result.kind === 'ok') {
			onReview(result.data.review);
			dispatch({
				announcement: `Saved. ${reviewStatusText(result.data.review)}.`,
				type: 'decided',
			});
			return;
		}
		dispatch({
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
		dispatch({ pending: 'sign-out', type: 'started' });
		const isSignedOut = await postLogout();
		dispatch({
			announcement: isSignedOut ? 'Signed out.' : 'Signing out failed. Try again.',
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
					<Text
						color={review ? REVIEW_STATUSES[review.state].tone : 'secondary'}
						fontWeight="label"
					>
						{reviewStatusText(review)}
					</Text>
					{progress ? ` · ${progressText(progress)}` : null}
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
					display="grid"
					gap="space.16"
					renderRoot={(domProps) => <form {...domProps} noValidate onSubmit={submit} />}
				>
					<TextField
						className={styles.note}
						isDisabled={!canDecide || isBusy}
						isInvalid={noteError !== undefined}
						maxLength={MAX_NOTE_LENGTH}
						onChange={(value) => dispatch({ note: value, type: 'noteChanged' })}
						value={note}
					>
						<Label className={styles.noteLabel}>
							Note
							<span className={styles.noteHint}>required to request changes</span>
						</Label>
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
								Reload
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
						Sign in with GitHub to review
					</Link>
					<Text color="secondary" elementType="p" typography="label">
						Approving or requesting changes needs write access to the repository.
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
		notes.push(
			'No visual-review check ran for this commit, so there is nothing to approve. Re-run the visual regression workflow on the pull request, or push a new commit.',
		);
	} else if (review.kind === 'failed') {
		notes.push('The comparison failed, so there are no changes to decide on. Re-run it.');
	} else if (review.kind === 'pending') {
		notes.push('The comparison is still running. Decisions open when it finishes.');
	} else if (review.kind === 'clean') {
		notes.push('This comparison found no visual changes, so there is nothing to decide.');
	}
	if (review?.kind === 'review' && review.reasons.includes('infrastructure')) {
		notes.push('This pull request changes visual testing infrastructure.');
	}
	if (review?.kind === 'review' && !report) {
		notes.push('There is no report for this comparison yet, so it cannot be reviewed here.');
	} else if (report && review && review.kind !== 'failed' && !isCurrent) {
		notes.push(
			'This report is out of date: a newer commit or comparison exists. Reload the page to review it.',
		);
	} else if (refusal) {
		notes.push(DECISION_ERROR_MESSAGES[refusal]);
	}
	if (review?.kind === 'review' && session.kind === 'ok' && session.data.user) {
		if (!session.data.canReview) notes.push('Reviewing needs write access to the repository.');
	}
	if (session.kind !== 'ok' && session.kind !== 'loading' && review?.kind === 'review') {
		notes.push('Sign-in is unavailable right now.');
	}
	return notes;
}

function progressText({ total, viewed }: { total: number; viewed: number }) {
	const remaining = total - viewed;
	if (remaining === 0) return `You have viewed all ${total} captures.`;
	return `${viewed} of ${total} viewed. You can decide before viewing the rest.`;
}
