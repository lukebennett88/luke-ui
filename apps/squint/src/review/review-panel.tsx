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
import { FieldError, Label, TextArea, TextField } from 'react-aria-components';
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
import type { PullRequestReview } from './use-pull-request-review.js';

const MAX_NOTE_LENGTH = 500;
const NO_FLAGS: ReadonlyArray<{ id: string; label: string }> = [];

export const REVIEW_SECTION_ID = 'pull-request-review';

type ReviewPanelProps = {
	flags?: ReadonlyArray<{ id: string; label: string }>;
	isCompact: boolean;
	onFlagSelect?: (captureId: string) => void;
	progress?: { total: number; viewed: number };
	report: Report | undefined;
	review: PullRequestReview | undefined;
};

function useReviewControls() {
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

/** Local flags and the pull request's visual review check. */
export function ReviewPanel({
	flags = NO_FLAGS,
	isCompact,
	onFlagSelect,
	progress,
	report,
	review,
}: ReviewPanelProps) {
	const controls = useReviewControls();
	const reviewed = (progress?.viewed ?? 0) + flags.length;
	const pullReview = review?.pullReview;
	const currentReview = pullReview?.kind === 'loaded' ? pullReview.review : null;
	let checkLabel = 'Checks on GitHub';
	if (currentReview)
		checkLabel = isCompact ? 'View check on GitHub' : 'Visual review check on GitHub';
	return (
		<Box
			aria-labelledby="review-panel-title"
			backgroundColor="surface.subdued"
			className={styles.panel}
			data-review-panel
			display="flex"
			elementType="section"
			flexDirection="column"
			gap="space.24"
			id={REVIEW_SECTION_ID}
			minInlineSize="0"
			padding={{ initial: 'space.16', bp768: 'space.24' }}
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
				<Text color="secondary" elementType="p" typography="label">
					{`${reviewed} of ${progress.total} reviewed · ${progress.total - reviewed} unreviewed`}
				</Text>
			) : null}
			{flags.length > 0 && onFlagSelect ? (
				<Stack gap="space.8">
					<Heading level={3} typography="label">
						Flagged captures
					</Heading>
					<Text color="secondary" elementType="p" typography="label">
						Flags stay in this browser.
					</Text>
					<Stack
						aria-label="Flagged captures"
						elementType="ul"
						gap="space.4"
						listStyle="none"
						margin="0"
						paddingInlineStart="0"
					>
						{flags.map((flag) => (
							<li key={flag.id}>
								<Button
									aria-label={`Inspect ${flag.label}`}
									className={styles.flagButton}
									onPress={() => onFlagSelect(flag.id)}
									prominence="low"
								>
									<span className={styles.flagLabel}>{flag.label}</span>
								</Button>
							</li>
						))}
					</Stack>
				</Stack>
			) : null}
			{pullReview?.kind === 'loading' ? (
				<LoadingSpinner aria-label="Loading the review check" />
			) : null}
			{pullReview?.kind === 'unavailable' || pullReview?.kind === 'failed' ? (
				<Text color="secondary" elementType="p" typography="label">
					{pullReview.kind === 'unavailable'
						? "Couldn't reach the review service. Open the checks on GitHub."
						: "Couldn't load the review check. Reload the report to try again."}
				</Text>
			) : null}
			{review && pullReview?.kind === 'loaded' ? (
				<ReviewControls
					controls={controls}
					report={report}
					review={pullReview.review}
					reviewState={review}
				/>
			) : null}
		</Box>
	);
}

type ReviewControlsProps = {
	controls: ReturnType<typeof useReviewControls>;
	report: Report | undefined;
	review: Review | null;
	reviewState: PullRequestReview;
};

function ReviewControls(props: ReviewControlsProps) {
	const { controls, report, review, reviewState } = props;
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
				<Text color="secondary" elementType="p" typography="label">
					{'GitHub check · '}
					<Text
						color={review ? REVIEW_STATUSES[review.state].tone : 'secondary'}
						fontWeight="label"
					>
						{reviewStatusText(review)}
					</Text>
				</Text>
				{notes.length > 0 ? (
					<Stack elementType="ul" gap="space.4" listStyle="none" margin="0" paddingInlineStart="0">
						{notes.map((text) => (
							<Text color="secondary" elementType="li" key={text} typography="label">
								{text}
							</Text>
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
						<Label className={styles.noteLabel}>Review note</Label>
						<Text color="secondary" slot="description" typography="label">
							A note is required to request changes. Squint sends your decision and note to GitHub.
						</Text>
						<TextArea className={styles.textArea} ref={noteRef} />
						<Box
							display="flex"
							gap="space.8"
							justifyContent="space-between"
							style={{ minBlockSize: '20px' }}
						>
							<FieldError className={styles.error}>{noteError}</FieldError>
							<Text
								className={styles.noteLength}
								color="secondary"
								fontVariantNumeric="tabular-nums"
								// The count isn't a field slot, so opt out of TextField's slotted text context.
								slot={null}
								typography="label"
							>{`${note.length}/${MAX_NOTE_LENGTH}`}</Text>
						</Box>
					</TextField>
					<Box
						alignItems="center"
						display={{ initial: 'grid', bp768: 'flex' }}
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
				<Cluster gap="space.8">
					<Text color="secondary" elementType="p" typography="label">
						{`Signed in as @${user.user.login}.`}
					</Text>
					<Button
						isDisabled={isBusy && pending !== 'sign-out'}
						isPending={pending === 'sign-out'}
						onPress={() => void signOut()}
						prominence="low"
						size="small"
					>
						Sign out
					</Button>
				</Cluster>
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
			<Text
				aria-live="polite"
				className={styles.announcement}
				color="secondary"
				elementType="p"
				role="status"
				typography="label"
			>
				{announcement}
			</Text>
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
			return {
				...state,
				announcement: action.announcement,
				note: '',
				noteError: undefined,
				pending: undefined,
			};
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
