// Visual review publishing helpers. Subcommands keep the YAML thin without a CI framework:
//   resolve-pr — find the open pull request for an event's commit, and decide what to record from
//                that commit's latest comparison, whichever event arrived
//   prepare    — rebuild a publishable site from the untrusted visual-regression-diff artefact,
//                in a deploy directory it creates itself
//   review     — record the `visual-review` check run for the commit and update the sticky pull
//                request comment, both as the visual review GitHub App
//   sweep      — fail every open pull request's passing check run whose comparison was never
//                recorded, and re-run the comparison of one whose baseline is no longer current
//
// The publish workflow runs this file with plain `node` and no install, so it imports Node
// built-ins only. It runs with secrets beside an artefact produced by pull request code. Treat
// every byte of that artefact as hostile.

import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { appendFile, lstat, mkdir, open, readFile, realpath, writeFile } from 'node:fs/promises';

export type VisualStatus = 'added' | 'changed' | 'removed' | 'unchanged';
export type PublishedStatus = Exclude<VisualStatus, 'unchanged'>;
type ImageKind = 'expected' | 'actual' | 'diff';

export type PublishedResult = {
	id: string;
	status: PublishedStatus;
	width?: number;
	height?: number;
	mismatchedPixels?: number;
	expectedViewport?: string;
	actualViewport?: string;
	/**
	 * SHA-256, in lowercase hex, of each PNG the capture has, expected before actual, each preceded by
	 * its role and a newline. The review app stores it when a reviewer marks the capture viewed, so a capture
	 * whose images change in a later commit shows as changed since viewed.
	 */
	fingerprint?: string;
};

export type PublishedMeta = {
	pullRequest: number;
	headSha: string;
	runId: number;
	runAttempt: number;
	generatedAt: string;
	/** The Visual baseline run the report was compared against, when the artefact names one. */
	baselineRunId: number | null;
	/** That run's attempt, which produced the baseline artefact. */
	baselineRunAttempt: number | null;
	/** The id of the baseline artefact the comparison downloaded. */
	baselineArtifactId: number | null;
};

/** The `summary.json` the viewer app fetches from a pull request's deployment. */
export type PublishedSummary = {
	schemaVersion: 1;
	meta: PublishedMeta;
	counts: Record<VisualStatus, number>;
	results: Array<PublishedResult>;
};

export type ArtifactSummary = {
	/** Validated results that differ from the baseline, sorted by id. */
	results: Array<PublishedResult>;
	unchanged: number;
};

export type WorkflowRunHead = {
	event: string;
	headSha: string;
	headRepository: string;
};

export type PullRequestCandidate = {
	number: number;
	head: { sha: string; ref?: string; repo: { full_name: string } | null };
};

export type PublishDecision =
	| { publish: true; number: number }
	| { publish: false; reason: string };

export type IssueComment = {
	id: number;
	body?: string | null;
	user: { login: string } | null;
};

export type CommentAction =
	| { type: 'create' }
	| { type: 'update'; commentId: number }
	| { type: 'skip' };

/**
 * What the latest Visual regression run for a commit means for review:
 * - `pending`: the comparison has not finished, so any earlier decision on the commit no longer
 *   applies
 * - `report`: the comparison ran and uploaded a report
 * - `skipped`: the `compare` job was skipped, because nothing visual could have changed
 * - `failed`: the run ended any way other than success or cancellation, or it succeeded without a
 *   report from a `compare` job that succeeded
 * - `conflict`: a comparison started by the sweep could not merge current `main` into the branch
 * - `cancelled`: the run was cancelled
 * - `none`: nothing to record, for example because the result is already recorded
 */
export type RunOutcome =
	| 'pending'
	| 'report'
	| 'skipped'
	| 'failed'
	| 'conflict'
	| 'cancelled'
	| 'none';

/**
 * What `review` records. `publish-failed` comes from the workflow, not the run: a step after the
 * App token failed or the job was cancelled, so the report may be missing or out of date.
 */
export type ReviewOutcome = Exclude<RunOutcome, 'none'> | 'publish-failed';

/**
 * - `pending`: a comparison is running, so the check is in progress
 * - `review`: someone must approve or request changes
 * - `clean`: nothing to review, so the check passes
 * - `failed`: there is no verified result to review, so the check fails
 */
export type ReviewKind = 'pending' | 'review' | 'clean' | 'failed';
export type ReviewReason = 'visual' | 'infrastructure';

/** Why a check run failed. Each one has its own title. */
export type FailureReason =
	| 'unfinished'
	| 'cancelled'
	| 'publish-failed'
	| 'needs-rebase'
	| 'unverified-baseline'
	| 'outdated-baseline';

export const FAILURE_TITLES: Record<FailureReason, string> = {
	cancelled: 'Comparison was cancelled',
	'needs-rebase': 'Needs a rebase onto main',
	'outdated-baseline': 'Baseline is out of date',
	'publish-failed': 'Publishing the report failed',
	unfinished: 'Comparison did not finish',
	'unverified-baseline': 'Baseline could not be verified',
};

export type ReviewDecision = {
	kind: ReviewKind;
	reasons: Array<ReviewReason>;
	/** Present when `kind` is `failed`. */
	failure?: FailureReason;
};

/**
 * The check run's `external_id`. Only this workflow writes it, and a decision never changes it,
 * so the review backend can tell which comparison run an approval applies to.
 */
export type CheckState = {
	v: 1;
	runId: number;
	runAttempt: number;
	baselineRunId: number | null;
	/** The baseline run's attempt when it was verified, so a re-run of it counts as a new baseline. */
	baselineRunAttempt: number | null;
	baselineSha: string | null;
	kind: ReviewKind;
	reasons: Array<ReviewReason>;
};

type CheckRunFields = {
	name: typeof CHECK_NAME;
	head_sha: string;
	details_url: string;
	external_id: string;
	output: { title: string; summary: string; text: string };
};

export type CheckConclusion = 'action_required' | 'failure' | 'success';

/**
 * A new pending check run is `in_progress`. GitHub ignores `in_progress` on a completed check run,
 * so a pending update to an existing one is `completed` with `action_required`.
 */
export type CheckRunPayload =
	| (CheckRunFields & { status: 'in_progress' })
	| (CheckRunFields & {
			status: 'completed';
			conclusion: CheckConclusion;
			completed_at: string;
	  });

export type ExistingCheckRun = {
	id: number;
	app: { slug: string } | null;
	status?: string | null;
	conclusion?: string | null;
	external_id?: string | null;
	output?: { title?: string | null; summary?: string | null; text?: string | null } | null;
};

/** The newest `Visual regression` pull request run for a commit, from the GitHub API. */
export type LatestComparison = {
	id: number;
	run_attempt: number;
	status?: string | null;
	conclusion?: string | null;
	/** When the run last changed, which for a completed run is about when it finished. */
	updated_at?: string | null;
};

/** The fields of a workflow run that decide whether it is a trustworthy baseline. */
export type BaselineRun = {
	id?: number;
	run_attempt?: number;
	path?: string | null;
	head_branch?: string | null;
	head_sha?: string | null;
	event?: string | null;
	status?: string | null;
	conclusion?: string | null;
	head_repository?: { full_name?: string | null } | null;
};

/** One entry of a workflow run's artefacts list. */
export type BaselineArtifact = { id: number; name: string; expired: boolean };

/** The baseline a comparison recorded in `baseline.json`: the exact run attempt and artefact. */
export type RecordedBaseline = { runId: number; runAttempt: number; artifactId: number };

/** One entry of the pull request files API. */
export type PullFile = { filename: string; previous_filename?: string; status: string };

/** A file read through the contents API at one side of the pull request. */
export type FileContent =
	| { kind: 'missing' }
	| { kind: 'too-large' }
	| { kind: 'text'; text: string };

export type FileReader = (file: string, side: 'base' | 'head') => Promise<FileContent>;

/** Hidden marker that identifies the one sticky comment this script owns. */
export const COMMENT_MARKER = '<!-- luke-ui-visual-review -->';

/** The review status inside the sticky comment, which the review backend rewrites in place. */
export const COMMENT_STATUS_START = '<!-- visual-review-status -->';
export const COMMENT_STATUS_END = '<!-- /visual-review-status -->';

/** The check run branch protection requires. The visual review GitHub App owns it. */
export const CHECK_NAME = 'visual-review';

/**
 * Older history entries drop off once either bound is reached, so the check run text stays under
 * GitHub's 65,535 characters.
 */
export const MAX_HISTORY_ENTRIES = 50;
export const MAX_HISTORY_CHARS = 60_000;

/** The check run summary has the same 65,535-character limit as its text. */
export const MAX_SUMMARY_CHARS = 60_000;

/**
 * Files that decide how screenshots are captured and compared. A pull request that changes one of
 * them needs a comparison. List the changes alongside any screenshot differences.
 * Each entry is a path prefix.
 */
export const INFRASTRUCTURE_PATHS: ReadonlyArray<string> = [
	'.github/scripts/package.json',
	'.github/scripts/visual-ci.ts',
	'.github/scripts/visual-gate.sh',
	'.github/scripts/visual-impact.ts',
	'.github/scripts/visual-local.ts',
	'.github/visual-playwright/',
	'.github/workflows/visual-baseline.yml',
	'.github/workflows/visual-image.yml',
	'.github/workflows/visual-regression.yml',
	'.npmrc',
	'.pnpmfile.cjs',
	'packages/@luke-ui/react/scripts/visual-regression',
	'packages/@luke-ui/react/src/core/test-utils/',
	'packages/@luke-ui/react/vitest.config.ts',
	'patches/',
	'turbo.json',
];

/**
 * Configuration files that apply wherever they sit in the workspace, so a nested copy is
 * infrastructure too.
 */
export const INFRASTRUCTURE_FILE_NAMES: ReadonlyArray<string> = [
	'.npmrc',
	'.pnpmfile.cjs',
	'turbo.json',
];

/** Past this the pull request files API stops listing, so the rest cannot be checked. */
export const MAX_LISTED_PULL_FILES = 3_000;

/** A `package.json` or `pnpm-workspace.yaml` larger than this is infrastructure unread. */
export const MAX_COMPARED_FILE_BYTES = 1024 * 1024;

/** `package.json` fields a pull request can change without changing how the comparison runs. */
const PACKAGE_JSON_DEPENDENCY_FIELDS: ReadonlySet<string> = new Set([
	'dependencies',
	'devDependencies',
	'optionalDependencies',
	'peerDependencies',
	'version',
]);

/** Also bounds how many results the artefact can list, since each one costs bytes. */
export const MAX_SUMMARY_BYTES = 5 * 1024 * 1024;

/** Cloudflare Pages rejects files over 25 MiB. Stay clear of that limit. */
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

/**
 * Cloudflare Pages allows 20,000 files in one deployment. The suite has about 320 captures, so
 * a report where every one changed is under 1,000 files.
 */
export const MAX_PUBLISHED_FILES = 3_000;

/**
 * Budget for one report. The whole capture set is about 11 MB and a report where every capture
 * changed is about 35 MB, so this only stops an artefact built to waste storage and upload time.
 */
export const MAX_PUBLISHED_BYTES = 300 * 1024 * 1024;

/**
 * How long after a comparison finishes the sweep leaves it to the publisher. Past this, a finished
 * comparison the check run does not record is taken as one whose every publication failed.
 */
export const SWEEP_GRACE_MS = 30 * 60_000;

/**
 * The sweep restarts at most this many comparisons in one run. The rest keep reading `Comparing`
 * and are restarted by the next sweep, so one baseline change cannot start every open pull
 * request's comparison at once.
 */
export const MAX_RECOMPARES_PER_SWEEP = 5;

/** The sweep reads at most this many open pull requests. */
const MAX_SWEPT_PULL_PAGES = 3;

const DIFF_ARTIFACT_NAME = 'visual-regression-diff';
const BASELINE_ARTIFACT_NAME = 'visual-baseline';
const SUMMARY_FILE = 'summary.json';
const BASELINE_FILE = 'baseline.json';
const MAX_BASELINE_BYTES = 1024;
const BASELINE_WORKFLOW_PATH = '.github/workflows/visual-baseline.yml';
const BASELINE_BRANCH = 'main';
const BASELINE_EVENTS: ReadonlySet<string> = new Set(['push', 'workflow_dispatch']);
const COMPARISON_WORKFLOW_FILE = 'visual-regression.yml';
const COMPARE_JOB_NAME = 'compare';
/** The `compare` step that fails when current `main` conflicts with a dispatched branch. */
const MERGE_STEP_NAME = 'Require a mergeable branch';
const MAX_FILE_PAGES = MAX_LISTED_PULL_FILES / 100;
const MAX_LISTED_INFRASTRUCTURE_FILES = 20;
const MAX_TITLE_LENGTH = 100;
const APP_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,99}$/;
const DIFF_DIR = 'diff';
const SHORT_SHA_LENGTH = 7;
const API_PAGE_SIZE = 100;
const MAX_COMMENT_PAGES = 50;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const CAPTURE_ID_PATTERN = /^[a-z0-9-]+\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VIEWPORT_PATTERN = /^\d{1,5}x\d{1,5}$/;
const SHA_PATTERN = /^[0-9a-f]{40}$/;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d{0,14}$/;
const REPOSITORY_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/** A check run that needs review blocks merging until a decision replaces `action_required`. */
const CONCLUSIONS: Record<Exclude<ReviewKind, 'pending'>, CheckConclusion> = {
	clean: 'success',
	failed: 'failure',
	review: 'action_required',
};

/** The PNGs each status publishes. Nothing else is ever copied out of the artefact. */
const IMAGE_KINDS: Record<PublishedStatus, ReadonlyArray<ImageKind>> = {
	added: ['actual'],
	changed: ['expected', 'actual', 'diff'],
	removed: ['expected'],
};

/**
 * The events that start a comparison of a pull request: the `pull_request` trigger, and a dispatch
 * on the pull request's own branch, which the sweep makes when the baseline moves. A dispatch on any
 * other ref never matches a pull request's head, so `decidePublish` still rejects it.
 */
export function isComparisonEvent(event: string): boolean {
	return event === 'pull_request' || event === 'workflow_dispatch';
}

/**
 * Decides which pull request a finished Visual regression run may publish to.
 *
 * The answer comes from the run's own head commit and the GitHub API, never from artefact
 * content. Only an open pull request whose head is still exactly that commit qualifies, so a
 * stale run cannot overwrite the report for a newer push.
 */
export function decidePublish(
	run: WorkflowRunHead,
	pulls: ReadonlyArray<PullRequestCandidate>,
): PublishDecision {
	if (!isComparisonEvent(run.event)) {
		return {
			publish: false,
			reason: `The run was triggered by ${JSON.stringify(run.event)}, not a pull request.`,
		};
	}

	const match = pulls.find(
		(pull) => pull.head.sha === run.headSha && pull.head.repo?.full_name === run.headRepository,
	);
	if (match === undefined) {
		return {
			publish: false,
			reason: `No open pull request from ${run.headRepository} has head ${run.headSha}. The run is stale or its pull request has closed.`,
		};
	}

	// The number is written to GITHUB_OUTPUT and into the deploy command, so prove its shape.
	if (!Number.isSafeInteger(match.number) || match.number <= 0) {
		return { publish: false, reason: 'GitHub returned an invalid pull request number.' };
	}

	return { number: match.number, publish: true };
}

/**
 * Validates the artefact's `summary.json` and keeps only the fields the viewer needs.
 *
 * Path fields (`expected`, `actual`, `diff`) and any other unknown keys are dropped. Image paths
 * are later derived from the validated id alone.
 */
export function parseArtifactSummary(raw: string): ArtifactSummary {
	if (Buffer.byteLength(raw) > MAX_SUMMARY_BYTES) {
		throw new Error(`${SUMMARY_FILE} is larger than ${MAX_SUMMARY_BYTES} bytes.`);
	}

	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		throw new Error(`${SUMMARY_FILE} is not valid JSON.`);
	}

	if (!isRecord(data)) throw new Error(`${SUMMARY_FILE} must be an object.`);
	if (!isRecord(data.counts)) throw new Error(`${SUMMARY_FILE} counts must be an object.`);
	const unchanged = requireCount(data.counts.unchanged, 'counts.unchanged');

	if (!Array.isArray(data.results)) throw new Error(`${SUMMARY_FILE} results must be an array.`);

	const seen = new Set<string>();
	const results: Array<PublishedResult> = [];
	for (const [index, entry] of data.results.entries()) {
		const result = parseResult(entry, `results[${index}]`);
		if (seen.has(result.id)) throw new Error(`Duplicate capture id ${JSON.stringify(result.id)}.`);
		seen.add(result.id);
		if (result.status === 'unchanged') continue;
		results.push({ ...result, status: result.status });
	}

	results.sort((a, b) => (a.id < b.id ? -1 : 1));
	return { results, unchanged };
}

export type RunMeta = Omit<
	PublishedMeta,
	'baselineArtifactId' | 'baselineRunAttempt' | 'baselineRunId'
>;

/** Reads run metadata from workflow-provided environment values, never from the artefact. */
export function parseMeta(
	env: Record<string, string | undefined>,
	now: () => Date = () => new Date(),
): RunMeta {
	const headSha = env.HEAD_SHA ?? '';
	if (!SHA_PATTERN.test(headSha)) throw new Error('HEAD_SHA must be a 40-character commit SHA.');

	return {
		pullRequest: requirePositiveInteger(env.PR_NUMBER, 'PR_NUMBER'),
		headSha,
		runId: requirePositiveInteger(env.RUN_ID, 'RUN_ID'),
		runAttempt: requirePositiveInteger(env.RUN_ATTEMPT, 'RUN_ATTEMPT'),
		generatedAt: now().toISOString(),
	};
}

/**
 * Reads the baseline run, attempt, and artefact the comparison recorded. The artefact is hostile, so
 * this only proves the shape. `review` checks through the GitHub API that they name the current
 * baseline from `main`. A run with no file, or with a file that names only the run, recorded no
 * exact baseline and gets `null`, which `review` records as unverified.
 */
export function parseBaseline(raw: string | undefined): RecordedBaseline | null {
	if (raw === undefined) return null;
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		throw new Error(`${BASELINE_FILE} is not valid JSON.`);
	}
	if (!isRecord(data)) throw new Error(`${BASELINE_FILE} must be an object.`);
	const runId = requireBaselineId(data.runId, 'runId');
	if (data.runAttempt === undefined || data.artifactId === undefined) return null;
	return {
		artifactId: requireBaselineId(data.artifactId, 'artifactId'),
		runAttempt: requireBaselineId(data.runAttempt, 'runAttempt'),
		runId,
	};
}

function requireBaselineId(value: unknown, label: string): number {
	if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) {
		throw new Error(`${BASELINE_FILE} ${label} must be a positive integer.`);
	}
	return value;
}

/**
 * Builds the publishable site in `outDir` from an untrusted artefact directory.
 *
 * The output is an allow-list: the rewritten `summary.json` and the PNGs each validated result
 * implies. Anything else in the artefact, such as `_worker.js`, `_redirects`, `_headers`,
 * `_routes.json`, a `functions` directory, or HTML, is never read and so can never be published.
 *
 * Wrangler runs from the parent of `outDir`, where it would pick up a `functions` directory or
 * a Wrangler configuration file. This function creates that parent itself and refuses one that
 * already exists, so the directory is known to hold the site and nothing else.
 */
export async function prepareSite(options: {
	artifactDir: string;
	outDir: string;
	meta: RunMeta;
}): Promise<PublishedSummary> {
	const { artifactDir, outDir } = options;

	const artifactRoot = await realpath(artifactDir);
	const rawSummary = await readContainedFile({
		file: path.join(artifactDir, SUMMARY_FILE),
		label: SUMMARY_FILE,
		maxBytes: MAX_SUMMARY_BYTES,
		root: artifactRoot,
	});
	const { results, unchanged } = parseArtifactSummary(rawSummary.toString('utf8'));
	const baselineFile = path.join(artifactDir, BASELINE_FILE);
	const rawBaseline = (await lstat(baselineFile).catch(() => undefined))
		? await readContainedFile({
				file: baselineFile,
				label: BASELINE_FILE,
				maxBytes: MAX_BASELINE_BYTES,
				root: artifactRoot,
			})
		: undefined;
	const baseline = parseBaseline(rawBaseline?.toString('utf8'));
	const meta: PublishedMeta = {
		...options.meta,
		baselineArtifactId: baseline?.artifactId ?? null,
		baselineRunAttempt: baseline?.runAttempt ?? null,
		baselineRunId: baseline?.runId ?? null,
	};

	const diffRoot = path.join(artifactRoot, DIFF_DIR);
	const images = results.flatMap((result) => {
		return IMAGE_KINDS[result.status].map((kind) => {
			const label = imagePath(result.id, kind);
			return {
				file: path.join(artifactDir, ...label.split('/')),
				id: result.id,
				kind,
				label,
				maxBytes: MAX_IMAGE_BYTES,
				root: diffRoot,
			};
		});
	});
	// One more file for summary.json itself.
	if (images.length + 1 > MAX_PUBLISHED_FILES) {
		throw new Error(`Refusing to publish more than ${MAX_PUBLISHED_FILES} files.`);
	}

	// Check every file and the total size before writing anything.
	const sizes = await Promise.all(images.map((image) => containedFileSize(image)));
	let expectedBytes = 0;
	for (const size of sizes) expectedBytes = addToBudget(expectedBytes, size);

	const deployDir = path.dirname(outDir);
	await mkdir(deployDir).catch((error: NodeJS.ErrnoException) => {
		if (error.code !== 'EEXIST') throw error;
		throw new Error(`Refusing to deploy from ${deployDir} because it already exists.`);
	});
	await mkdir(outDir);

	let publishedBytes = 0;
	// IMAGE_KINDS lists expected before actual, so each hash reads them in that order.
	const fingerprints = new Map<string, ReturnType<typeof createHash>>();
	for (const image of images) {
		// Sequential: at most one screenshot is held in memory at a time.
		// oxlint-disable-next-line no-await-in-loop
		const bytes = await readContainedFile(image);
		if (!bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
			throw new Error(`${image.label} is not a PNG.`);
		}
		// Counts the bytes actually read, in case a file changed after the size check.
		publishedBytes = addToBudget(publishedBytes, bytes.length);
		if (image.kind !== 'diff') {
			const hash = fingerprints.get(image.id) ?? createHash('sha256');
			// The role keeps an added capture's fingerprint apart from a removed one with the same bytes.
			hash.update(`${image.kind}\n`);
			hash.update(bytes);
			fingerprints.set(image.id, hash);
		}

		const destination = path.join(outDir, ...image.label.split('/'));
		// oxlint-disable-next-line no-await-in-loop
		await mkdir(path.dirname(destination), { recursive: true });
		// oxlint-disable-next-line no-await-in-loop
		await writeFile(destination, bytes);
	}

	for (const result of results) {
		const hash = fingerprints.get(result.id);
		if (hash) result.fingerprint = hash.digest('hex');
	}
	const summary: PublishedSummary = {
		schemaVersion: 1,
		meta,
		counts: countResults(results, unchanged),
		results,
	};
	const summaryJson = `${JSON.stringify(summary, null, '\t')}\n`;
	addToBudget(publishedBytes, Buffer.byteLength(summaryJson));
	await writeFile(path.join(outDir, SUMMARY_FILE), summaryJson);
	return summary;
}

/**
 * Decides what a Visual regression run means for review. A successful run skipped comparing only
 * when its `compare` job was skipped. A `compare` job that succeeded without uploading a report did
 * not finish, so a missing artefact alone never passes the check. Every other conclusion, including
 * `neutral`, `skipped`, `stale`, a missing one, and any GitHub adds later, is a run without a
 * verified comparison, so it fails rather than leaving an earlier result in place.
 */
export function decideRunOutcome(options: {
	status: string | null | undefined;
	conclusion: string | null | undefined;
	/** The conclusion of the run attempt's `compare` job, or `undefined` when it has none. */
	compareConclusion: string | null | undefined;
	hasArtifact: boolean;
	/** Whether the `compare` job failed at its `Require a mergeable branch` step. */
	mergeConflict?: boolean;
}): Exclude<RunOutcome, 'none'> {
	if (options.status !== 'completed') return 'pending';
	switch (options.conclusion) {
		case 'failure':
			return options.mergeConflict === true ? 'conflict' : 'failed';
		case 'success':
			if (options.compareConclusion === 'skipped') return 'skipped';
			if (options.compareConclusion === 'success' && options.hasArtifact) return 'report';
			return 'failed';
		case 'cancelled':
			return 'cancelled';
		default:
			return 'failed';
	}
}

/** The `external_id` of a check run, or `undefined` when it is not one this workflow wrote. */
export function recordedState(run: ExistingCheckRun | undefined): Partial<CheckState> | undefined {
	if (run === undefined) return undefined;
	let state: unknown;
	try {
		state = JSON.parse(run.external_id ?? '');
	} catch {
		return undefined;
	}
	return isRecord(state) && state.v === 1 ? (state as Partial<CheckState>) : undefined;
}

/**
 * Whether the check run already records this comparison, so writing it again would change nothing
 * or would discard a decision. A recorded failure is written again, so a failed publication is
 * retried by the next event.
 */
export function isAlreadyRecorded(options: {
	recorded: ExistingCheckRun | undefined;
	runId: number;
	runAttempt: number;
	outcome: RunOutcome;
}): boolean {
	const state = recordedState(options.recorded);
	if (state === undefined) return false;
	if (state.runId !== options.runId || state.runAttempt !== options.runAttempt) return false;
	if (options.outcome === 'pending') return state.kind === 'pending';
	return state.kind === 'review' || state.kind === 'clean';
}

/**
 * Whether a failed publication can be recorded when `resolve-pr` failed and the pull request may
 * be unknown. Best effort: only on a commit the App already checks, or one that is still an open
 * pull request's head, so a failure never adds a check run to an unrelated commit.
 */
export function canRecordFailedPublication(options: {
	pullRequest: number | undefined;
	recorded: ExistingCheckRun | undefined;
}): boolean {
	return options.pullRequest !== undefined || options.recorded !== undefined;
}

export type ReconcilePlan =
	| { outcome: Exclude<RunOutcome, 'none'>; runId: number; runAttempt: number }
	| { outcome: 'none'; reason: string };

/**
 * What to record for a commit, from its latest comparison rather than the event that started this
 * workflow. A dropped, late, or duplicated event is then harmless: whichever event arrives next
 * records the latest comparison's state, and one that finds it already recorded writes nothing.
 */
export function planReconcile(options: {
	latest: LatestComparison | undefined;
	compareConclusion: string | null | undefined;
	hasArtifact: boolean;
	mergeConflict?: boolean;
	recorded: ExistingCheckRun | undefined;
}): ReconcilePlan {
	const { latest } = options;
	if (latest === undefined) {
		return { outcome: 'none', reason: 'The commit has no Visual regression pull request run.' };
	}
	const { runId, runAttempt } = requireRunIdentity(latest);

	const outcome = decideRunOutcome({
		compareConclusion: options.compareConclusion,
		conclusion: latest.conclusion,
		hasArtifact: options.hasArtifact,
		mergeConflict: options.mergeConflict,
		status: latest.status,
	});
	if (isAlreadyRecorded({ outcome, recorded: options.recorded, runAttempt, runId })) {
		return {
			outcome: 'none',
			reason: `Run ${runId} attempt ${runAttempt} is already recorded.`,
		};
	}
	return { outcome, runAttempt, runId };
}

/** The comparison's run id and attempt, proven to be positive integers before they are recorded. */
function requireRunIdentity(latest: LatestComparison): { runId: number; runAttempt: number } {
	if (!Number.isSafeInteger(latest.id) || latest.id <= 0) {
		throw new Error('GitHub returned an invalid run id.');
	}
	if (!Number.isSafeInteger(latest.run_attempt) || latest.run_attempt <= 0) {
		throw new Error('GitHub returned an invalid run attempt.');
	}
	return { runAttempt: latest.run_attempt, runId: latest.id };
}

/** What the sweep writes on a check run: how it reads, never the record in its `external_id`. */
export type SweepPresentation = {
	conclusion: CheckConclusion;
	title: string;
	historyEntry: string;
	/** Replaces the whole summary. Without it, only the summary's status line changes. */
	summary?: string;
};

/**
 * - `none`: leave the check run alone
 * - `write`: change how the check run reads. With `recompare`, the comparison it describes is
 *   against a baseline that is no longer current, so the sweep also starts a new comparison.
 * - `recompare`: the check run already reads `Comparing` for a stale comparison, so only start the
 *   new comparison. It retries one that the cap or a failure left unstarted.
 */
export type SweepPlan =
	| { action: 'none'; reason: string }
	| ({ action: 'write'; recompare?: boolean } & SweepPresentation)
	| { action: 'recompare'; reason: string };

/**
 * What the sweep writes for one check run. The sweep only invalidates: it stops a check run passing,
 * and never changes the record, which only the publisher writes. It catches what the publisher
 * cannot, because the publisher did not run or every run of it failed:
 *
 * - the check run passes on a record that is not a result
 * - the latest comparison is not the one recorded, so the recorded result no longer applies. Once it
 *   has finished for {@link SWEEP_GRACE_MS} without being recorded, every publication of it is taken
 *   to have failed.
 * - the recorded baseline is no longer the newest one, because `Visual baseline` moved. The result
 *   is not wrong, only out of date, so the check run reads `Comparing` and the sweep starts a new
 *   comparison against the current baseline. A pass never describes an older baseline, and a
 *   pull request that did not change passes again by itself.
 *
 * A check run that does not pass already blocks merging, so it is left alone. That also makes the
 * sweep idempotent. The exceptions are a check run still waiting for a result long after the
 * latest comparison finished, which would otherwise never say that its publication failed, and a
 * check run that waits on a stale baseline, which is restarted until its comparison exists.
 */
export function planSweep(options: {
	state: Partial<CheckState>;
	/** The check run's conclusion, which a decision may have set whatever the record says. */
	conclusion: string | null | undefined;
	/** The title the check run currently shows. */
	title?: string | null;
	latest: LatestComparison | undefined;
	newestBaseline: BaselineRun | undefined;
	now: Date;
	/**
	 * Whether a comparison can be dispatched for the pull request. When it cannot, a stale baseline
	 * fails the check run, and only a push replaces it.
	 */
	canDispatch?: boolean;
}): SweepPlan {
	const canDispatch = options.canDispatch ?? true;
	const { state, latest } = options;
	const latestRun = latest === undefined ? undefined : requireRunIdentity(latest);
	const recordsLatest =
		latestRun !== undefined &&
		latestRun.runId === state.runId &&
		latestRun.runAttempt === state.runAttempt;
	// A missing or unreadable time counts as past the grace period, so it fails closed.
	const finishedAt = Date.parse(latest?.updated_at ?? '');
	const pastGrace =
		latest?.status === 'completed' &&
		!(Number.isFinite(finishedAt) && options.now.getTime() - finishedAt < SWEEP_GRACE_MS);
	const run = `Comparison run ${latestRun?.runId} (attempt ${latestRun?.runAttempt})`;
	const notRecorded: SweepPlan = {
		action: 'write',
		conclusion: 'failure',
		historyEntry: `${run} was not recorded`,
		title: FAILURE_TITLES['publish-failed'],
	};

	if (options.conclusion !== 'success') {
		// A comparison this sweep or an earlier one declared stale and has not replaced yet. The
		// title is what the sweep wrote, so a pull request that needs review is not restarted.
		const staleTitles = [statusText('pending'), FAILURE_TITLES['outdated-baseline']];
		if (
			recordsLatest &&
			latest?.status === 'completed' &&
			(state.kind === 'review' || state.kind === 'clean') &&
			options.title !== undefined &&
			options.title !== null &&
			staleTitles.includes(options.title) &&
			isStaleBaseline(state, options.newestBaseline)
		) {
			if (!canDispatch) {
				return options.title === FAILURE_TITLES['outdated-baseline']
					? { action: 'none', reason: 'The check run already fails on the stale baseline.' }
					: staleBaselineFailure(state);
			}
			return {
				action: 'recompare',
				reason: `${run} is against a baseline that is no longer current.`,
			};
		}
		// A check run that is in progress or needs action waits for a result of the latest
		// comparison. Once that comparison has long finished, none is coming, so the check run
		// says so instead of reading `Comparing` or an older attempt's `Needs review` for ever.
		const waiting = options.conclusion == null || options.conclusion === 'action_required';
		const hasResult = recordsLatest && (state.kind === 'review' || state.kind === 'clean');
		if (waiting && pastGrace && !hasResult) return notRecorded;
		return { action: 'none', reason: 'The check run does not pass.' };
	}

	if (state.kind !== 'review' && state.kind !== 'clean') {
		return {
			action: 'write',
			conclusion: 'failure',
			historyEntry: `The check run passed on ${state.kind === 'pending' ? 'an unfinished comparison' : 'a failed result'}`,
			title: FAILURE_TITLES['publish-failed'],
		};
	}
	if (latest === undefined) {
		return { action: 'none', reason: 'The commit has no Visual regression pull request run.' };
	}

	if (!recordsLatest) {
		if (latest.status !== 'completed') {
			return {
				action: 'write',
				conclusion: 'action_required',
				historyEntry: `${run} started`,
				title: statusText('pending'),
			};
		}
		// The publisher may still be recording it, but the recorded result already no longer applies.
		if (!pastGrace) {
			return {
				action: 'write',
				conclusion: 'action_required',
				historyEntry: `${run} finished and is not recorded yet`,
				title: statusText('pending'),
			};
		}
		return notRecorded;
	}

	if (isStaleBaseline(state, options.newestBaseline)) {
		if (!canDispatch) return staleBaselineFailure(state);
		// `action_required` is the check run's `Comparing`, which cannot pass. The new comparison
		// records a new result, so no approval given against the old baseline carries over.
		return {
			action: 'write',
			conclusion: 'action_required',
			historyEntry: `Baseline run ${state.baselineRunId} (attempt ${state.baselineRunAttempt ?? '?'}) is no longer current. Comparing again`,
			recompare: true,
			title: statusText('pending'),
		};
	}

	return { action: 'none', reason: `${run} is recorded against the current baseline.` };
}

/**
 * Whether a recorded result was compared against a baseline that is no longer the newest. A result
 * with no baseline is a skipped comparison, which compared nothing, so it never goes stale.
 */
function isStaleBaseline(state: Partial<CheckState>, newestBaseline: BaselineRun | undefined) {
	const baselineRunId = state.baselineRunId ?? null;
	return (
		baselineRunId !== null &&
		!isCurrentBaseline(newestBaseline, baselineRunId, state.baselineRunAttempt ?? null)
	);
}

/** A stale result the sweep cannot replace, so it fails until a push gives a new comparison. */
function staleBaselineFailure(state: Partial<CheckState>): SweepPlan {
	return {
		action: 'write',
		conclusion: 'failure',
		historyEntry: `Baseline run ${state.baselineRunId} (attempt ${state.baselineRunAttempt ?? '?'}) is no longer current`,
		title: FAILURE_TITLES['outdated-baseline'],
	};
}

const STATUS_LINE_PATTERN = /^\*\*Status:\*\* .*$/m;

/** The body of a presentation write. It carries no `external_id`, so the record is untouched. */
export type PresentationBody = {
	status: 'completed';
	completed_at: string;
	conclusion: CheckConclusion;
	output: { title: string; summary: string; text: string };
};

/**
 * A check run update that changes how the check reads and nothing else. The summary keeps the
 * report it describes, with its status line rewritten, and the history gains one entry.
 */
export function presentationBody(options: {
	existing: ExistingCheckRun;
	presentation: SweepPresentation;
	now: Date;
}): PresentationBody {
	const { existing, presentation, now } = options;
	const statusLine = `**Status:** ${presentation.title}`;
	const previous = existing.output?.summary ?? '';
	const summary =
		presentation.summary ??
		(STATUS_LINE_PATTERN.test(previous)
			? previous.replace(STATUS_LINE_PATTERN, () => statusLine)
			: `${statusLine}\n`);
	return {
		completed_at: now.toISOString(),
		conclusion: presentation.conclusion,
		output: {
			summary: capText(summary, MAX_SUMMARY_CHARS),
			text: prependHistory(
				existing.output?.text,
				`${formatTimestamp(now)} · ${presentation.historyEntry}`,
			),
			title: presentation.title.slice(0, MAX_TITLE_LENGTH),
		},
		status: 'completed',
	};
}

const RESTORED_TITLES: Record<ReviewKind, string> = {
	clean: 'No visual changes',
	failed: 'Comparison failed',
	pending: 'Comparing',
	review: 'Needs review',
};

/**
 * How a check run reads for the record it holds, written after a sweep landed on a record the
 * publisher wrote at the same moment. The report summary the sweep replaced cannot be rebuilt here,
 * so a result says where the report still is. A record that cannot be read fails.
 */
export function restoredPresentation(run: ExistingCheckRun): SweepPresentation {
	const state = recordedState(run);
	const kind: ReviewKind =
		state?.kind === 'pending' || state?.kind === 'review' || state?.kind === 'clean'
			? state.kind
			: 'failed';
	const title = RESTORED_TITLES[kind];
	const note =
		kind === 'pending'
			? ''
			: '\nA sweep written at the same moment replaced the report summary. The visual review app still has the report.\n';
	return {
		conclusion: kind === 'pending' ? 'action_required' : CONCLUSIONS[kind],
		historyEntry: 'Sweep withdrawn: a newer result was recorded at the same time',
		summary: `**Status:** ${title}\n${note}`,
		title,
	};
}

/** After this many restores that each landed on yet another record, the sweep stops trying. */
export const MAX_SWEEP_RESTORES = 3;

/** Reads the check run, or updates it and returns it as stored after the update. */
export type CheckRunRequest = (
	request: { method: 'GET' } | { method: 'PATCH'; body: PresentationBody },
) => Promise<ExistingCheckRun>;

export type SweepWrite =
	| { written: false; reason: string }
	| { written: true; restored: boolean; title: string };

/**
 * Writes a planned presentation without ever replacing a record. GitHub has no conditional write,
 * so the sweep reads the check run again just before it writes, and skips when the record or the
 * conclusion it planned against has changed. Its write sends no `external_id`, so the response
 * names the record the write landed on. When that is not the planned one, a publication landed in
 * between and the sweep overwrote how it reads: the sweep then writes that record's own
 * presentation, and checks that response the same way. `success` is written only to restore a clean
 * result. After {@link MAX_SWEEP_RESTORES} restores it leaves the check needing action, which cannot
 * pass. A restore that fails is tried again, because giving up would leave the sweep's failure on a
 * newer result.
 */
export async function writeSweepPresentation(options: {
	planned: ExistingCheckRun;
	presentation: SweepPresentation;
	request: CheckRunRequest;
	now: () => Date;
}): Promise<SweepWrite> {
	const { planned, request, now } = options;
	const fresh = await request({ method: 'GET' });
	if (fresh.external_id !== planned.external_id || fresh.conclusion !== planned.conclusion) {
		return { reason: 'The check run changed after it was read.', written: false };
	}

	let target = planned.external_id;
	let presentation = options.presentation;
	let stored = await request({
		body: presentationBody({ existing: fresh, now: now(), presentation }),
		method: 'PATCH',
	});
	for (let restores = 0; stored.external_id !== target; restores += 1) {
		target = stored.external_id;
		presentation = restoredPresentation(stored);
		if (restores === MAX_SWEEP_RESTORES) presentation.conclusion = 'action_required';
		const body = presentationBody({ existing: stored, now: now(), presentation });
		// Sequential: each response decides whether another write is needed.
		// oxlint-disable-next-line no-await-in-loop
		stored = await withRetries(() => request({ body, method: 'PATCH' }));
		if (restores === MAX_SWEEP_RESTORES) break;
	}
	return {
		restored: presentation !== options.presentation,
		title: presentation.title,
		written: true,
	};
}

const RESTORE_TRIES = 3;

/** Runs `attempt` until it succeeds, at most {@link RESTORE_TRIES} times, then rethrows. */
async function withRetries<T>(attempt: () => Promise<T>): Promise<T> {
	for (let tries = 1; ; tries += 1) {
		try {
			// Sequential: a retry follows the failure before it.
			// oxlint-disable-next-line no-await-in-loop
			return await attempt();
		} catch (error) {
			if (tries === RESTORE_TRIES) throw error;
		}
	}
}

/**
 * Whether the comparison a publisher run is about to record is still the commit's latest one. Read
 * just before the check run write, so a run that spent minutes deploying an older comparison never
 * replaces a newer result. A failed read rejects, which fails the step.
 */
export async function revalidateComparison(options: {
	read: () => Promise<LatestComparison | undefined>;
	runId: number;
	runAttempt: number;
}): Promise<{ write: true } | { write: false; reason: string }> {
	const latest = await options.read();
	if (latest?.id === options.runId && latest.run_attempt === options.runAttempt) {
		return { write: true };
	}
	const newer =
		latest === undefined ? 'no comparison' : `run ${latest.id} attempt ${latest.run_attempt}`;
	return {
		reason: `Run ${options.runId} attempt ${options.runAttempt} is no longer the latest comparison: the commit now has ${newer}. A later publisher run records it.`,
		write: false,
	};
}

/**
 * Whether a failed publication is for an older comparison than the one the check run already
 * records as a result. Recording it would replace that newer result, or a decision on it, with a
 * failure that no longer applies.
 */
export function isSupersededFailure(options: {
	latest: LatestComparison | undefined;
	runId: number;
	runAttempt: number;
	recorded: ExistingCheckRun | undefined;
}): boolean {
	const { latest } = options;
	if (latest === undefined) return false;
	if (latest.id === options.runId && latest.run_attempt === options.runAttempt) return false;
	const state = recordedState(options.recorded);
	return (
		state?.runId === latest.id &&
		state.runAttempt === latest.run_attempt &&
		(state.kind === 'review' || state.kind === 'clean')
	);
}

/**
 * The latest `Visual baseline` run, if it passes {@link verifiedBaselineSha}.
 */
export function newestBaselineRun(
	runs: ReadonlyArray<BaselineRun>,
	repository: string,
): BaselineRun | undefined {
	const run = runs[0];
	if (run === undefined || verifiedBaselineSha(run, repository) === null) return undefined;
	return run;
}

/**
 * Whether the baseline a report was compared against is still the newest one, both by run and by
 * attempt. A dispatch or a re-run of `Visual baseline` replaces it without any change to `main`.
 */
export function isCurrentBaseline(
	newest: BaselineRun | undefined,
	baselineRunId: number | null,
	baselineRunAttempt: number | null,
): boolean {
	return (
		newest !== undefined &&
		baselineRunId !== null &&
		baselineRunAttempt !== null &&
		newest.id === baselineRunId &&
		newest.run_attempt === baselineRunAttempt
	);
}

/**
 * Checks the baseline a report recorded against the GitHub API at record time. `baselineSha` is
 * `null` when the baseline is unverified, and `baselineCurrent` is false when it was verified but is
 * no longer the one to compare against, as {@link decideReview} expects:
 *
 * - verified: the run is a successful `Visual baseline` run of `main`
 * - exact: the run is still at the recorded attempt, so no re-run replaced it, and its one unexpired
 *   baseline artefact is the one the comparison downloaded
 * - current: that run and attempt is the latest baseline
 */
export function checkRecordedBaseline(options: {
	recorded: RecordedBaseline | null;
	/** The recorded run from the API, or `undefined` when it could not be read. */
	run: BaselineRun | undefined;
	/** The recorded run's `visual-baseline` artefacts, or `undefined` when they could not be read. */
	artifacts: ReadonlyArray<BaselineArtifact> | undefined;
	newest: BaselineRun | undefined;
	repository: string;
}): { baselineSha: string | null; baselineCurrent: boolean } {
	const { recorded, run } = options;
	const unverified = { baselineCurrent: false, baselineSha: null };
	if (recorded === null || run === undefined) return unverified;
	const sha = verifiedBaselineSha(run, options.repository);
	if (sha === null) return unverified;
	// A re-run replaced the artefact the comparison used, so the baseline moved on.
	if (run.run_attempt !== recorded.runAttempt) return { baselineCurrent: false, baselineSha: sha };
	const usable = (options.artifacts ?? []).filter((artifact) => {
		return artifact.name === BASELINE_ARTIFACT_NAME && !artifact.expired;
	});
	if (usable.length !== 1 || usable[0]?.id !== recorded.artifactId) return unverified;
	return {
		baselineCurrent: isCurrentBaseline(options.newest, recorded.runId, recorded.runAttempt),
		baselineSha: sha,
	};
}

/**
 * Returns the commit a run names when it is a successful `Visual baseline` run of this
 * repository's `main`, and `null` for anything else. `repository.full_name` is always the base
 * repository, so the head repository is what proves the run built this repository's `main`.
 */
export function verifiedBaselineSha(run: BaselineRun, repository: string): string | null {
	const headSha = run.head_sha ?? '';
	const verified =
		run.path === BASELINE_WORKFLOW_PATH &&
		run.head_branch === BASELINE_BRANCH &&
		BASELINE_EVENTS.has(run.event ?? '') &&
		run.head_repository?.full_name === repository &&
		run.status === 'completed' &&
		run.conclusion === 'success' &&
		SHA_PATTERN.test(headSha);
	return verified ? headSha : null;
}

/** The changed paths that match the static infrastructure list, sorted and without duplicates. */
export function infrastructureChanges(files: ReadonlyArray<string>): Array<string> {
	const matches = files.filter((file) => {
		const name = file.slice(file.lastIndexOf('/') + 1);
		return (
			INFRASTRUCTURE_PATHS.some((prefix) => file.startsWith(prefix)) ||
			INFRASTRUCTURE_FILE_NAMES.includes(name)
		);
	});
	return [...new Set(matches)].toSorted();
}

/**
 * Whether a `package.json` change is infrastructure. Only dependency ranges and the version may
 * change: anything else, such as `scripts` or `pnpm`, can change how the comparison runs. A missing
 * file compares as `{}`. A file that is too large or not a JSON object is infrastructure.
 */
export function packageJsonIsInfrastructure(base: FileContent, head: FileContent): boolean {
	const before = readPackageJson(base);
	const after = readPackageJson(head);
	if (before === undefined || after === undefined) return true;
	return comparablePackageJson(before) !== comparablePackageJson(after);
}

/**
 * Root scripts that run without a command naming them: pnpm's install hooks, and `pre` and `post`
 * scripts around another script. Names that only start with `pre` or `post`, such as `preview`,
 * count too.
 */
const ROOT_HOOK_SCRIPT_PATTERN = /^(?:pre|post|pnpm:)|^(?:dependencies|install|prepare)$/;

/**
 * Whether a change to the root `package.json` is infrastructure. It follows
 * `packageJsonIsInfrastructure`, except that adding a root script is not infrastructure unless it
 * is a hook. A new root script runs only when something names it, and the workflows, the existing
 * scripts, and `turbo.json` (which has to register a root task as `//#name`) can only name it by
 * changing, which counts on its own. Changing or removing an existing root script still counts.
 */
export function rootPackageJsonIsInfrastructure(base: FileContent, head: FileContent): boolean {
	const before = readPackageJson(base);
	const after = readPackageJson(head);
	if (before === undefined || after === undefined) return true;
	const beforeScripts = before.scripts ?? {};
	const afterScripts = after.scripts ?? {};
	if (!isRecord(beforeScripts) || !isRecord(afterScripts)) return true;
	for (const [name, script] of Object.entries(afterScripts)) {
		const existing = Object.hasOwn(beforeScripts, name);
		if (existing ? beforeScripts[name] !== script : ROOT_HOOK_SCRIPT_PATTERN.test(name))
			return true;
	}
	for (const name of Object.keys(beforeScripts)) {
		if (!Object.hasOwn(afterScripts, name)) return true;
	}
	return comparablePackageJson(before, 'scripts') !== comparablePackageJson(after, 'scripts');
}

/** A `package.json` as an object. A missing file reads as `{}`, and an unreadable one as `undefined`. */
function readPackageJson(content: FileContent): Record<string, unknown> | undefined {
	if (content.kind === 'missing') return {};
	if (content.kind === 'too-large') return undefined;
	if (Buffer.byteLength(content.text) > MAX_COMPARED_FILE_BYTES) return undefined;
	let data: unknown;
	try {
		data = JSON.parse(content.text);
	} catch {
		return undefined;
	}
	return isRecord(data) ? data : undefined;
}

/** The fields that can change the comparison, as canonical JSON. `ignored` names one more to skip. */
function comparablePackageJson(data: Record<string, unknown>, ignored?: string): string {
	const rest = Object.fromEntries(
		Object.entries(data).filter(
			([key]) => !PACKAGE_JSON_DEPENDENCY_FIELDS.has(key) && key !== ignored,
		),
	);
	return canonicalJson(rest);
}

/** JSON with object keys sorted, so key order alone never counts as a change. */
function canonicalJson(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
	if (isRecord(value)) {
		const entries = Object.keys(value)
			.toSorted()
			.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`);
		return `{${entries.join(',')}}`;
	}
	return JSON.stringify(value);
}

const TOP_LEVEL_KEY_PATTERN = /^[^\s#]/;
const CATALOG_KEY_PATTERN = /^catalogs?:/;
const YAML_ANCHOR_PATTERN = /(?:^|[\s:,[{-])&\S/;

/**
 * Removes the top-level `catalog:` and `catalogs:` blocks from a `pnpm-workspace.yaml`. A block runs
 * from its key line to the next line that starts at column 0 and is neither blank nor a comment.
 * Returns `undefined` when a removed line defines a YAML anchor, because an alias elsewhere could
 * carry the catalog's values into a setting that is compared.
 */
export function stripCatalogBlocks(text: string): string | undefined {
	const kept: Array<string> = [];
	let inCatalog = false;
	for (const line of text.split('\n')) {
		if (TOP_LEVEL_KEY_PATTERN.test(line)) inCatalog = CATALOG_KEY_PATTERN.test(line);
		if (!inCatalog) {
			kept.push(line);
			continue;
		}
		if (YAML_ANCHOR_PATTERN.test(line)) return undefined;
	}
	return kept.join('\n');
}

/**
 * Whether a `pnpm-workspace.yaml` change is infrastructure. Only the catalog blocks may change.
 * Everything else, such as `overrides` or `patchedDependencies`, is compared verbatim.
 */
export function workspaceIsInfrastructure(base: FileContent, head: FileContent): boolean {
	const before = comparableWorkspace(base);
	const after = comparableWorkspace(head);
	return before === undefined || after === undefined || before !== after;
}

function comparableWorkspace(content: FileContent): string | undefined {
	if (content.kind === 'missing') return '';
	if (content.kind === 'too-large') return undefined;
	if (Buffer.byteLength(content.text) > MAX_COMPARED_FILE_BYTES) return undefined;
	return stripCatalogBlocks(content.text);
}

const COMPARED_FILES: Record<string, (base: FileContent, head: FileContent) => boolean> = {
	'package.json': packageJsonIsInfrastructure,
	'pnpm-workspace.yaml': workspaceIsInfrastructure,
};

/** Shown in place of the files a pull request too large to list may hide. */
export const UNLISTED_FILES_ENTRY = `(files past the ${MAX_LISTED_PULL_FILES.toLocaleString('en')} GitHub lists)`;

/**
 * The pull request's visual testing infrastructure changes, sorted. Both the new and the previous
 * name of a renamed file count. `package.json` and `pnpm-workspace.yaml` are read at both sides of
 * the pull request and count only when their change could alter the comparison. A file that the
 * pull request says exists but cannot be read is infrastructure.
 */
export async function findInfrastructureChanges(options: {
	files: ReadonlyArray<PullFile>;
	/** False when the pull request changes more files than the API lists. */
	complete: boolean;
	read: FileReader;
}): Promise<Array<string>> {
	const { files, read } = options;
	const paths = files.flatMap((file) => {
		return file.previous_filename === undefined
			? [file.filename]
			: [file.filename, file.previous_filename];
	});
	const found = new Set(infrastructureChanges(paths));

	const reads: Array<{ path: string; base: boolean; head: boolean }> = [];
	for (const file of files) {
		const created =
			file.status === 'added' || file.status === 'renamed' || file.status === 'copied';
		reads.push({ base: !created, head: file.status !== 'removed', path: file.filename });
		if (file.previous_filename !== undefined) {
			reads.push({ base: true, head: file.status === 'copied', path: file.previous_filename });
		}
	}

	const checks = reads
		.filter(({ path: file }) => !found.has(file))
		.map(async (expected) => {
			const compare =
				expected.path === 'package.json'
					? rootPackageJsonIsInfrastructure
					: COMPARED_FILES[expected.path.slice(expected.path.lastIndexOf('/') + 1)];
			if (compare === undefined) return;
			const [base, head] = await Promise.all([
				read(expected.path, 'base'),
				read(expected.path, 'head'),
			]);
			const unreadable =
				(expected.base && base.kind === 'missing') || (expected.head && head.kind === 'missing');
			if (unreadable || compare(base, head)) found.add(expected.path);
		});
	await Promise.all(checks);

	const changes = [...found].toSorted();
	if (!options.complete) changes.push(UNLISTED_FILES_ENTRY);
	return changes;
}

/** Whether a comparison needs review, and why. */
export function decideReview(options: {
	outcome: ReviewOutcome;
	differing: number;
	infrastructureFiles: ReadonlyArray<string>;
	/** The verified baseline commit, or `null` when the report's baseline is missing or unverified. */
	baselineSha: string | null;
	/** Whether the verified baseline matches the latest `Visual baseline` run and attempt. */
	baselineCurrent: boolean;
}): ReviewDecision {
	const { outcome } = options;
	switch (outcome) {
		case 'pending':
			return { kind: 'pending', reasons: [] };
		case 'failed':
			return { failure: 'unfinished', kind: 'failed', reasons: [] };
		case 'cancelled':
			return { failure: 'cancelled', kind: 'failed', reasons: [] };
		case 'conflict':
			return { failure: 'needs-rebase', kind: 'failed', reasons: [] };
		case 'publish-failed':
			return { failure: 'publish-failed', kind: 'failed', reasons: [] };
		case 'skipped':
			// Infrastructure paths are never prose-only, so a skipped run that changes them is wrong.
			if (options.infrastructureFiles.length > 0) {
				return { failure: 'unfinished', kind: 'failed', reasons: [] };
			}
			return { kind: 'clean', reasons: [] };
		case 'report': {
			if (options.baselineSha === null) {
				return { failure: 'unverified-baseline', kind: 'failed', reasons: [] };
			}
			if (!options.baselineCurrent) {
				return { failure: 'outdated-baseline', kind: 'failed', reasons: [] };
			}
			if (options.differing === 0) return { kind: 'clean', reasons: [] };
			const reasons: Array<ReviewReason> = ['visual'];
			if (options.infrastructureFiles.length > 0) reasons.push('infrastructure');
			return { kind: 'review', reasons };
		}
	}
}

/** The status line text shared by the check run and the sticky comment. */
export function statusText(kind: ReviewKind, failure: FailureReason = 'unfinished'): string {
	switch (kind) {
		case 'pending':
			return 'Comparing';
		case 'review':
			return 'Needs review';
		case 'clean':
			return 'No visual changes';
		case 'failed':
			return FAILURE_TITLES[failure];
	}
}

/** `2026-11-16 03:22 UTC`. */
export function formatTimestamp(date: Date): string {
	return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

const HISTORY_HEADING = '### History\n\n';

/**
 * Prepends one entry to a check run's history, newest first. Lines that are not entries are
 * dropped. The oldest entries fall off until the history has at most {@link MAX_HISTORY_ENTRIES}
 * entries and {@link MAX_HISTORY_CHARS} characters.
 */
export function prependHistory(previousText: string | null | undefined, entry: string): string {
	const newest = `- ${entry}`.slice(0, MAX_HISTORY_CHARS - HISTORY_HEADING.length - 1);
	const entries = [newest];
	let length = HISTORY_HEADING.length + newest.length + 1;
	const previous = (previousText ?? '').split('\n').filter((line) => line.startsWith('- '));
	for (const line of previous) {
		if (entries.length >= MAX_HISTORY_ENTRIES) break;
		length += line.length + 1;
		if (length > MAX_HISTORY_CHARS) break;
		entries.push(line);
	}
	return `${HISTORY_HEADING}${entries.map((line) => `${line}\n`).join('')}`;
}

/** Cuts text to `max` characters, saying so at the end. */
export function capText(text: string, max: number): string {
	if (text.length <= max) return text;
	const note = '\n\n(Truncated.)\n';
	return `${text.slice(0, max - note.length)}${note}`;
}

function countParts(counts: Record<VisualStatus, number>): Array<string> {
	return (['changed', 'added', 'removed'] as const)
		.filter((status) => counts[status] > 0)
		.map((status) => `${counts[status]} ${status}`);
}

function countsTable(counts: Record<VisualStatus, number>): Array<string> {
	return [
		'| changed | added | removed | unchanged |',
		'| --- | --- | --- | --- |',
		`| ${counts.changed} | ${counts.added} | ${counts.removed} | ${counts.unchanged} |`,
	];
}

function infrastructureList(files: ReadonlyArray<string>): Array<string> {
	const listed = files.slice(0, MAX_LISTED_INFRASTRUCTURE_FILES).map((file) => `- \`${file}\``);
	const more = files.length - listed.length;
	return more > 0 ? [...listed, `- and ${more} more`] : listed;
}

/**
 * The `visual-review` check run for one comparison run. Its first summary line is the status,
 * which the review backend rewrites when someone approves or requests changes.
 */
export function checkRunPayload(options: {
	state: CheckState;
	/** Why a `failed` check failed. */
	failure?: FailureReason;
	headSha: string;
	/** Unknown only when a failed publication is recorded before the pull request was resolved. */
	pullRequest: number | undefined;
	repository: string;
	/** Present when the run published a report. */
	summary: PublishedSummary | undefined;
	infrastructureFiles: ReadonlyArray<string>;
	appUrl: string;
	previousText: string | null | undefined;
	/** Whether the commit already has this App's check run, which the payload then updates. */
	updatesExisting: boolean;
	now: Date;
}): CheckRunPayload {
	const { state, summary, infrastructureFiles, now } = options;
	const appUrl = requireHttpsOrigin(options.appUrl, 'APP_URL');
	const detailsUrl =
		options.pullRequest === undefined ? `${appUrl}/` : `${appUrl}/?pr=${options.pullRequest}`;
	const runUrl = `https://github.com/${options.repository}/actions/runs/${state.runId}`;
	const status = statusText(state.kind, options.failure);
	const run = `Comparison run ${state.runId} (attempt ${state.runAttempt})`;

	if (state.kind === 'pending') {
		const fields: CheckRunFields = {
			details_url: detailsUrl,
			external_id: JSON.stringify(state),
			head_sha: options.headSha,
			name: CHECK_NAME,
			output: {
				// Only the status, so no earlier report table describes a comparison still running.
				summary: `**Status:** ${status}\n`,
				text: prependHistory(options.previousText, `${formatTimestamp(now)} · ${run} started`),
				title: status,
			},
		};
		// GitHub ignores a PATCH back to `in_progress` on a completed check run, so an existing
		// one is completed as `action_required` instead. Either way the check cannot pass, and
		// the external id's `pending` kind is what readers act on.
		if (options.updatesExisting) {
			return {
				...fields,
				completed_at: now.toISOString(),
				conclusion: 'action_required',
				status: 'completed',
			};
		}
		return { ...fields, status: 'in_progress' };
	}

	const reasonParts: Array<string> = [];
	if (state.reasons.includes('visual') && summary !== undefined) {
		reasonParts.push(countParts(summary.counts).join(', '));
	}
	if (state.reasons.includes('infrastructure')) {
		reasonParts.push('visual testing infrastructure changed');
	}
	const title = state.kind === 'review' ? `${status}: ${reasonParts.join('; ')}` : status;

	const baseline =
		state.baselineRunId === null
			? 'an unrecorded baseline'
			: `baseline run [${state.baselineRunId}](https://github.com/${options.repository}/actions/runs/${state.baselineRunId})${
					state.baselineSha === null
						? ' (unverified)'
						: ` (attempt ${state.baselineRunAttempt ?? '?'}) from \`main@${state.baselineSha.slice(0, SHORT_SHA_LENGTH)}\``
				}`;

	const lines = [`**Status:** ${status}`, ''];
	if (summary !== undefined) lines.push(...countsTable(summary.counts), '');
	if (state.kind !== 'failed') lines.push(`[Review in the visual review app](${detailsUrl})`, '');
	lines.push(
		`Comparison run [${state.runId}](${runUrl}) (attempt ${state.runAttempt}) against ${baseline}.`,
	);
	if (state.kind !== 'clean' && infrastructureFiles.length > 0) {
		lines.push(
			'',
			'This pull request changes the visual testing infrastructure.',
			'',
			...infrastructureList(infrastructureFiles),
		);
	}

	const entry = `${formatTimestamp(now)} · ${run}: ${status.toLowerCase()}`;

	return {
		completed_at: now.toISOString(),
		conclusion: CONCLUSIONS[state.kind],
		details_url: detailsUrl,
		external_id: JSON.stringify(state),
		head_sha: options.headSha,
		name: CHECK_NAME,
		output: {
			summary: capText(`${lines.join('\n')}\n`, MAX_SUMMARY_CHARS),
			text: prependHistory(options.previousText, entry),
			title: title.slice(0, MAX_TITLE_LENGTH),
		},
		status: 'completed',
	};
}

/**
 * The one check run this App already made for the commit, if any. Re-running a comparison updates
 * it instead of adding a second run with the same name.
 */
export function findOwnCheckRun(
	runs: ReadonlyArray<ExistingCheckRun>,
	appSlug: string,
): ExistingCheckRun | undefined {
	return runs.filter((run) => run.app?.slug === appSlug).toSorted((a, b) => b.id - a.id)[0];
}

/** The sticky comment body: the review status, the counts, and a link to the review app. */
export function commentMarkdown(options: {
	kind: Exclude<ReviewKind, 'pending'>;
	failure?: FailureReason;
	pullRequest: number;
	headSha: string;
	summary: PublishedSummary | undefined;
	infrastructureFiles: ReadonlyArray<string>;
	/** Viewer origin, for example `https://luke-ui-visual-review.pages.dev`. */
	appUrl: string;
}): string {
	const { kind, summary } = options;
	const appUrl = requireHttpsOrigin(options.appUrl, 'APP_URL');
	const shortSha = options.headSha.slice(0, SHORT_SHA_LENGTH);

	const lines = [
		COMMENT_MARKER,
		'## Visual review',
		'',
		COMMENT_STATUS_START,
		`**Status:** ${statusText(kind, options.failure)}`,
		COMMENT_STATUS_END,
		'',
	];
	if (summary !== undefined && summary.results.length > 0) {
		lines.push(...countsTable(summary.counts), '');
	}
	if (kind !== 'clean' && options.infrastructureFiles.length > 0) {
		lines.push('This pull request changes the visual testing infrastructure.', '');
	}
	if (kind !== 'failed') {
		lines.push(`**[Review in the visual review app](${appUrl}/?pr=${options.pullRequest})**`, '');
	}
	lines.push(`Report for \`${shortSha}\`.`, '');
	return lines.join('\n');
}

/** Finds the sticky comment: it must carry the marker and come from the given bot. */
export function findStickyComment(
	comments: ReadonlyArray<IssueComment>,
	author: string,
): IssueComment | undefined {
	return comments.find((candidate) => {
		return candidate.user?.login === author && (candidate.body ?? '').includes(COMMENT_MARKER);
	});
}

/**
 * One sticky comment per pull request. Only a report that needs review creates one, so a pull
 * request that never needed a review gets no comment at all. A pending comparison only updates the
 * status of an existing comment.
 */
export function decideCommentAction(
	kind: ReviewKind,
	existingCommentId: number | undefined,
): CommentAction {
	if (existingCommentId !== undefined) return { commentId: existingCommentId, type: 'update' };
	if (kind !== 'review') return { type: 'skip' };
	return { type: 'create' };
}

/**
 * Rewrites only the status block of an existing sticky comment, keeping the rest of its body.
 * Returns `undefined` when the body has no complete status block.
 */
export function replaceCommentStatus(body: string, status: string): string | undefined {
	const start = body.indexOf(COMMENT_STATUS_START);
	const end = body.indexOf(COMMENT_STATUS_END, start);
	if (start === -1 || end === -1) return undefined;
	return `${body.slice(0, start + COMMENT_STATUS_START.length)}\n**Status:** ${status}\n${body.slice(end)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireCount(value: unknown, label: string): number {
	if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
		throw new Error(`${SUMMARY_FILE} ${label} must be a non-negative integer.`);
	}
	return value;
}

function optionalCount(value: unknown, label: string): number | undefined {
	return value === undefined ? undefined : requireCount(value, label);
}

function optionalViewport(value: unknown, label: string): string | undefined {
	if (value === undefined) return undefined;
	if (typeof value !== 'string' || !VIEWPORT_PATTERN.test(value)) {
		throw new Error(`${SUMMARY_FILE} ${label} must look like "1280x720".`);
	}
	return value;
}

function isVisualStatus(value: unknown): value is VisualStatus {
	return value === 'added' || value === 'changed' || value === 'removed' || value === 'unchanged';
}

type ArtifactResult = Omit<PublishedResult, 'status'> & { status: VisualStatus };

function parseResult(entry: unknown, label: string): ArtifactResult {
	if (!isRecord(entry)) throw new Error(`${SUMMARY_FILE} ${label} must be an object.`);

	const { id, status } = entry;
	if (typeof id !== 'string' || !CAPTURE_ID_PATTERN.test(id)) {
		throw new Error(`${SUMMARY_FILE} ${label}.id is not a valid capture id.`);
	}
	if (!isVisualStatus(status)) {
		throw new Error(`${SUMMARY_FILE} ${label}.status is not a known status.`);
	}

	const result: ArtifactResult = { id, status };
	const width = optionalCount(entry.width, `${label}.width`);
	const height = optionalCount(entry.height, `${label}.height`);
	const mismatchedPixels = optionalCount(entry.mismatchedPixels, `${label}.mismatchedPixels`);
	const expectedViewport = optionalViewport(entry.expectedViewport, `${label}.expectedViewport`);
	const actualViewport = optionalViewport(entry.actualViewport, `${label}.actualViewport`);
	if (width !== undefined) result.width = width;
	if (height !== undefined) result.height = height;
	if (mismatchedPixels !== undefined) result.mismatchedPixels = mismatchedPixels;
	if (expectedViewport !== undefined) result.expectedViewport = expectedViewport;
	if (actualViewport !== undefined) result.actualViewport = actualViewport;
	return result;
}

function requirePositiveInteger(value: string | undefined, name: string): number {
	if (value === undefined || !POSITIVE_INTEGER_PATTERN.test(value)) {
		throw new Error(`${name} must be a positive integer.`);
	}
	return Number(value);
}

function countResults(
	results: ReadonlyArray<PublishedResult>,
	unchanged: number,
): Record<VisualStatus, number> {
	const counts = { added: 0, changed: 0, removed: 0, unchanged };
	for (const result of results) counts[result.status] += 1;
	return counts;
}

/** Site-relative image path, built from a pattern-validated id. */
function imagePath(id: string, kind: ImageKind): string {
	return `${DIFF_DIR}/${id}.${kind}.png`;
}

type ContainedFile = {
	file: string;
	/** Artefact-relative name used in error messages. */
	label: string;
	maxBytes: number;
	/** Resolved directory the file must stay inside. */
	root: string;
};

/**
 * Proves an artefact file is a regular file, within its size cap, that resolves inside `root`,
 * and returns its size. A symlink anywhere on the path fails one of those checks.
 */
async function containedFileSize(options: ContainedFile): Promise<number> {
	const { file, label, maxBytes, root } = options;

	const stats = await lstat(file).catch(() => undefined);
	if (stats === undefined) throw new Error(`Required file ${label} is missing.`);
	if (!stats.isFile()) throw new Error(`${label} is not a regular file.`);
	if (stats.size > maxBytes) throw new Error(`${label} is larger than ${maxBytes} bytes.`);

	const resolved = await realpath(file);
	if (!resolved.startsWith(`${root}${path.sep}`)) {
		throw new Error(`${label} resolves outside the artefact.`);
	}
	return stats.size;
}

/** Reads one artefact file after the {@link containedFileSize} checks. */
async function readContainedFile(options: ContainedFile): Promise<Buffer> {
	const { file, label, maxBytes } = options;
	await containedFileSize(options);

	// O_NOFOLLOW closes the gap between the checks above and the read.
	const handle = await open(await realpath(file), constants.O_RDONLY | constants.O_NOFOLLOW);
	try {
		const opened = await handle.stat();
		if (!opened.isFile()) throw new Error(`${label} is not a regular file.`);
		if (opened.size > maxBytes) throw new Error(`${label} is larger than ${maxBytes} bytes.`);
		return await handle.readFile();
	} finally {
		await handle.close();
	}
}

/** Adds `bytes` to a running total and fails once the report exceeds its size budget. */
function addToBudget(total: number, bytes: number): number {
	const next = total + bytes;
	if (next > MAX_PUBLISHED_BYTES) {
		throw new Error(`Refusing to publish more than ${MAX_PUBLISHED_BYTES} bytes.`);
	}
	return next;
}

function requireHttpsOrigin(value: string, name: string): string {
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		throw new Error(`${name} must be an https URL.`);
	}
	if (url.protocol !== 'https:') throw new Error(`${name} must be an https URL.`);
	return url.origin;
}

function requireEnv(name: string): string {
	const value = process.env[name];
	if (value === undefined || value === '') {
		throw new Error(`${name} is not set. This script only runs inside GitHub Actions.`);
	}
	return value;
}

async function writeOutput(name: string, value: string | number | boolean) {
	const file = requireEnv('GITHUB_OUTPUT');
	await appendFile(file, `${name}=${value}\n`);
}

async function writeStepSummary(markdown: string) {
	const file = requireEnv('GITHUB_STEP_SUMMARY');
	await appendFile(file, markdown);
}

function fail(message: string): never {
	process.stderr.write(`${message}\n`);
	process.exit(1);
}

function info(message: string) {
	process.stdout.write(`${message}\n`);
}

function requireRepository(): string {
	const repository = requireEnv('GITHUB_REPOSITORY');
	if (!REPOSITORY_PATTERN.test(repository)) {
		throw new Error('GITHUB_REPOSITORY is not in "owner/repo" form.');
	}
	return repository;
}

async function githubRequest<T>(options: {
	token: string;
	url: URL | string;
	method?: 'GET' | 'PATCH' | 'POST';
	body?: unknown;
}): Promise<T> {
	const { token, url, method = 'GET', body } = options;
	const response = await fetch(url, {
		body: body === undefined ? undefined : JSON.stringify(body),
		headers: {
			Accept: 'application/vnd.github+json',
			Authorization: `Bearer ${token}`,
			'X-GitHub-Api-Version': '2022-11-28',
		},
		method,
	});

	if (!response.ok) {
		throw new Error(`GitHub API ${response.status} for ${method} ${String(url)}`);
	}
	// A workflow dispatch answers 204 with no body.
	if (response.status === 204) return undefined as T;
	return (await response.json()) as T;
}

/**
 * Reads one repository file at a commit through the contents API, without holding more than
 * {@link MAX_COMPARED_FILE_BYTES} of it. The path comes from the pull request, so each segment is
 * encoded.
 */
async function readRepositoryFile(options: {
	token: string;
	repository: string;
	file: string;
	ref: string;
}): Promise<FileContent> {
	const { token, repository, file, ref } = options;
	const encoded = file.split('/').map((segment) => encodeURIComponent(segment));
	const url = new URL(`https://api.github.com/repos/${repository}/contents/${encoded.join('/')}`);
	url.searchParams.set('ref', ref);
	const response = await fetch(url, {
		headers: {
			Accept: 'application/vnd.github.raw+json',
			Authorization: `Bearer ${token}`,
			'X-GitHub-Api-Version': '2022-11-28',
		},
	});
	if (response.status === 404) {
		await response.body?.cancel();
		return { kind: 'missing' };
	}
	if (!response.ok) {
		await response.body?.cancel();
		throw new Error(`GitHub API ${response.status} for GET ${String(url)}`);
	}
	if (response.body === null) return { kind: 'text', text: '' };

	const chunks: Array<Uint8Array> = [];
	let size = 0;
	const reader = response.body.getReader();
	for (;;) {
		// Sequential: a stream yields one chunk at a time.
		// oxlint-disable-next-line no-await-in-loop
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > MAX_COMPARED_FILE_BYTES) {
			// oxlint-disable-next-line no-await-in-loop
			await reader.cancel();
			return { kind: 'too-large' };
		}
		chunks.push(value);
	}
	return { kind: 'text', text: Buffer.concat(chunks).toString('utf8') };
}

async function doNotPublish(reason: string) {
	info(`Nothing to publish: ${reason}`);
	await writeOutput('publish', false);
	await writeOutput('outcome', 'none');
}

/** Finds the open pull request whose head is exactly the event's commit, from the event's head. */
async function findPullRequest(options: {
	token: string;
	repository: string;
	run: WorkflowRunHead;
	headBranch: string;
}): Promise<PublishDecision> {
	const { token, repository, run, headBranch } = options;
	const pullsUrl = new URL(`https://api.github.com/repos/${repository}/pulls`);
	pullsUrl.searchParams.set('state', 'open');
	pullsUrl.searchParams.set('head', `${run.headRepository.split('/')[0]}:${headBranch}`);
	pullsUrl.searchParams.set('per_page', String(API_PAGE_SIZE));
	const pulls = await githubRequest<Array<PullRequestCandidate>>({ token, url: pullsUrl });
	return decidePublish(run, pulls);
}

/** The visual review App's own `visual-review` check run on a commit, if any. */
async function findAppCheckRun(options: {
	appToken: string;
	appSlug: string;
	repository: string;
	headSha: string;
}): Promise<ExistingCheckRun | undefined> {
	const { appToken, appSlug, repository, headSha } = options;
	const url = new URL(`https://api.github.com/repos/${repository}/commits/${headSha}/check-runs`);
	url.searchParams.set('check_name', CHECK_NAME);
	url.searchParams.set('filter', 'all');
	url.searchParams.set('per_page', String(API_PAGE_SIZE));
	const { check_runs: checkRuns } = await githubRequest<{ check_runs: Array<ExistingCheckRun> }>({
		token: appToken,
		url,
	});
	return findOwnCheckRun(checkRuns, appSlug);
}

/**
 * The latest comparison for a commit: the newest `Visual regression` pull request run for it. This
 * is the one source of truth for freshness that the review backend shares. A re-run keeps the run
 * id and raises `run_attempt` as soon as it is requested.
 */
async function fetchLatestComparison(options: {
	token: string;
	repository: string;
	headSha: string;
}): Promise<LatestComparison | undefined> {
	const { token, repository, headSha } = options;
	const runsUrl = new URL(
		`https://api.github.com/repos/${repository}/actions/workflows/${COMPARISON_WORKFLOW_FILE}/runs`,
	);
	runsUrl.searchParams.set('head_sha', headSha);
	// Pull request runs and dispatches on the pull request's branch both have the pull request's
	// head as their commit. The workflow has no other trigger.
	runsUrl.searchParams.set('per_page', '1');
	const { workflow_runs: latestRuns } = await githubRequest<{
		workflow_runs: Array<LatestComparison>;
	}>({ token, url: runsUrl });
	return latestRuns[0];
}

/** The event's head, read from the workflow environment. */
function eventHead(): { run: WorkflowRunHead; headBranch: string } {
	return {
		headBranch: process.env.HEAD_BRANCH ?? '',
		run: {
			event: process.env.RUN_EVENT ?? '',
			headRepository: process.env.HEAD_REPOSITORY ?? '',
			headSha: process.env.HEAD_SHA ?? '',
		},
	};
}

/**
 * Resolves the pull request for the event's commit, then reconciles from that commit's latest
 * comparison, whichever event started this workflow.
 */
async function resolvePr() {
	const { run, headBranch } = eventHead();

	// Decide the non-pull-request case before touching the API.
	if (!isComparisonEvent(run.event)) {
		const decision = decidePublish(run, []);
		await doNotPublish(decision.publish ? '' : decision.reason);
		return;
	}

	if (!SHA_PATTERN.test(run.headSha)) fail('HEAD_SHA must be a 40-character commit SHA.');
	if (headBranch === '' || !REPOSITORY_PATTERN.test(run.headRepository)) {
		// A deleted fork leaves the run without a head repository.
		await doNotPublish('The run has no head branch or head repository.');
		return;
	}

	const token = requireEnv('GITHUB_TOKEN');
	const repository = requireRepository();

	// The pull request's head must still be the event's commit, so the commit reconciled below is
	// the pull request's current head. An event for an older commit records nothing.
	const decision = await findPullRequest({ headBranch, repository, run, token });
	if (!decision.publish) {
		await doNotPublish(decision.reason);
		return;
	}

	const latest = await fetchLatestComparison({ headSha: run.headSha, repository, token });

	let compareConclusion: string | null | undefined;
	let hasArtifact = false;
	let mergeConflict = false;
	if (
		latest?.status === 'completed' &&
		(latest.conclusion === 'success' || latest.conclusion === 'failure')
	) {
		// Only the `compare` job says whether the run skipped comparing. A missing artefact alone
		// could also mean a comparison that never uploaded its report.
		const jobsUrl = new URL(
			`https://api.github.com/repos/${repository}/actions/runs/${latest.id}/attempts/${latest.run_attempt}/jobs`,
		);
		jobsUrl.searchParams.set('per_page', String(API_PAGE_SIZE));
		const { jobs } = await githubRequest<{
			jobs: Array<{
				name: string;
				conclusion: string | null;
				steps?: Array<{ name: string; conclusion: string | null }>;
			}>;
		}>({ token, url: jobsUrl });
		const compareJob = jobs.find((job) => job.name === COMPARE_JOB_NAME);
		compareConclusion = compareJob?.conclusion;
		mergeConflict =
			compareJob?.steps?.some(
				(step) => step.name === MERGE_STEP_NAME && step.conclusion === 'failure',
			) === true;

		if (latest.conclusion === 'success' && compareConclusion === 'success') {
			const artifactsUrl = new URL(
				`https://api.github.com/repos/${repository}/actions/runs/${latest.id}/artifacts`,
			);
			artifactsUrl.searchParams.set('name', DIFF_ARTIFACT_NAME);
			const artifacts = await githubRequest<{ total_count: number }>({
				token,
				url: artifactsUrl,
			});
			hasArtifact = artifacts.total_count > 0;
		}
	}

	// Check runs are readable only with the App token. Without it nothing is written anyway.
	const appToken = process.env.APP_TOKEN ?? '';
	const appSlug = process.env.APP_SLUG ?? '';
	const recorded =
		appToken !== '' && APP_SLUG_PATTERN.test(appSlug)
			? await findAppCheckRun({ appSlug, appToken, headSha: run.headSha, repository })
			: undefined;

	const plan = planReconcile({ compareConclusion, hasArtifact, latest, mergeConflict, recorded });
	if (plan.outcome === 'none') {
		await doNotPublish(plan.reason);
		return;
	}

	info(
		`Pull request #${decision.number} at ${run.headSha}: run ${plan.runId} attempt ${plan.runAttempt} is ${plan.outcome}.`,
	);
	await writeOutput('number', decision.number);
	await writeOutput('sha', run.headSha);
	await writeOutput('run-id', plan.runId);
	await writeOutput('run-attempt', plan.runAttempt);
	await writeOutput('outcome', plan.outcome);
	await writeOutput('publish', plan.outcome === 'report');
}

async function prepare(artifactDir: string | undefined, outDir: string | undefined) {
	if (artifactDir === undefined || outDir === undefined) {
		fail('Usage: visual-review prepare <artifactDir> <outDir>');
	}

	const summary = await prepareSite({
		artifactDir: path.resolve(artifactDir),
		meta: parseMeta(process.env),
		outDir: path.resolve(outDir),
	});
	const { counts } = summary;
	info(
		`Prepared ${path.resolve(outDir)}: ${counts.changed} changed, ${counts.added} added, ${counts.removed} removed, ${counts.unchanged} unchanged.`,
	);
}

async function listComments(token: string, repository: string, pullRequest: number) {
	const comments: Array<IssueComment> = [];
	for (let page = 1; page <= MAX_COMMENT_PAGES; page += 1) {
		const url = new URL(
			`https://api.github.com/repos/${repository}/issues/${pullRequest}/comments`,
		);
		url.searchParams.set('per_page', String(API_PAGE_SIZE));
		url.searchParams.set('page', String(page));
		// Sequential: each page decides whether another one exists.
		// oxlint-disable-next-line no-await-in-loop
		const batch = await githubRequest<Array<IssueComment>>({ token, url });
		comments.push(...batch);
		if (batch.length < API_PAGE_SIZE) break;
	}
	return comments;
}

/**
 * Lists the pull request's changed files. Past GitHub's 3,000-file limit the list is partial, and
 * `changedFiles` from the pull request tells when that happened.
 */
async function listPullFiles(options: {
	token: string;
	repository: string;
	pullRequest: number;
	changedFiles: number;
}) {
	const { token, repository, pullRequest, changedFiles } = options;
	const files: Array<PullFile> = [];
	for (let page = 1; page <= MAX_FILE_PAGES; page += 1) {
		const url = new URL(`https://api.github.com/repos/${repository}/pulls/${pullRequest}/files`);
		url.searchParams.set('per_page', String(API_PAGE_SIZE));
		url.searchParams.set('page', String(page));
		// Sequential: each page decides whether another one exists.
		// oxlint-disable-next-line no-await-in-loop
		const batch = await githubRequest<Array<PullFile>>({ token, url });
		files.push(
			...batch.map((file) => {
				const entry: PullFile = { filename: file.filename, status: file.status };
				if (typeof file.previous_filename === 'string') {
					entry.previous_filename = file.previous_filename;
				}
				return entry;
			}),
		);
		if (batch.length < API_PAGE_SIZE) break;
	}
	const complete = files.length < MAX_LISTED_PULL_FILES && changedFiles <= files.length;
	return { complete, files };
}

/**
 * The pull request's visual testing infrastructure changes, compared between the pull request's
 * base and the commit being recorded.
 */
async function pullInfrastructureChanges(options: {
	token: string;
	repository: string;
	pullRequest: number;
	headSha: string;
}): Promise<Array<string>> {
	const { token, repository, pullRequest, headSha } = options;
	const pull = await githubRequest<{
		base: { sha: string };
		head: { sha: string };
		changed_files: number;
	}>({ token, url: `https://api.github.com/repos/${repository}/pulls/${pullRequest}` });
	if (pull.head.sha !== headSha) {
		throw new Error(`Pull request #${pullRequest} no longer has head ${headSha}.`);
	}
	const baseSha = pull.base.sha;
	if (!SHA_PATTERN.test(baseSha)) throw new Error('GitHub returned an invalid base SHA.');
	if (!Number.isSafeInteger(pull.changed_files)) {
		throw new Error('GitHub returned an invalid changed file count.');
	}

	const { complete, files } = await listPullFiles({
		changedFiles: pull.changed_files,
		pullRequest,
		repository,
		token,
	});
	return findInfrastructureChanges({
		complete,
		files,
		read: (file, side) => {
			return readRepositoryFile({
				file,
				ref: side === 'base' ? baseSha : headSha,
				repository,
				token,
			});
		},
	});
}

/**
 * Reads the baseline run the report names and its `visual-baseline` artefacts. Either one that
 * cannot be read is `undefined`, which {@link checkRecordedBaseline} treats as unverified.
 */
async function readRecordedBaseline(token: string, repository: string, runId: number) {
	const read = async <T>(url: URL | string): Promise<T | undefined> => {
		try {
			return await githubRequest<T>({ token, url });
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			info(`Could not read baseline run ${runId}: ${reason}`);
			return undefined;
		}
	};
	const artifactsUrl = new URL(
		`https://api.github.com/repos/${repository}/actions/runs/${runId}/artifacts`,
	);
	artifactsUrl.searchParams.set('name', BASELINE_ARTIFACT_NAME);
	artifactsUrl.searchParams.set('per_page', String(API_PAGE_SIZE));
	const [run, listed] = await Promise.all([
		read<BaselineRun>(`https://api.github.com/repos/${repository}/actions/runs/${runId}`),
		read<{ artifacts: Array<BaselineArtifact> }>(artifactsUrl),
	]);
	return { artifacts: listed?.artifacts, run };
}

/**
 * The latest `Visual baseline` run of `main`, if successful. GitHub's status filter can omit
 * the latest run.
 */
async function fetchNewestBaseline(token: string, repository: string) {
	const url = new URL(
		`https://api.github.com/repos/${repository}/actions/workflows/visual-baseline.yml/runs`,
	);
	url.searchParams.set('branch', BASELINE_BRANCH);
	url.searchParams.set('per_page', '1');
	const { workflow_runs: runs } = await githubRequest<{ workflow_runs: Array<BaselineRun> }>({
		token,
		url,
	});
	return newestBaselineRun(runs, repository);
}

/** The exact baseline a prepared summary records, or `null` when it names none. */
function baselineOf(meta: PublishedMeta): RecordedBaseline | null {
	const { baselineArtifactId, baselineRunAttempt, baselineRunId } = meta;
	if (baselineRunId === null || baselineRunAttempt === null || baselineArtifactId === null) {
		return null;
	}
	return { artifactId: baselineArtifactId, runAttempt: baselineRunAttempt, runId: baselineRunId };
}

const REVIEW_OUTCOMES: ReadonlyArray<string> = [
	'pending',
	'report',
	'skipped',
	'failed',
	'cancelled',
	'conflict',
	'publish-failed',
] satisfies ReadonlyArray<ReviewOutcome>;

function isReviewOutcome(value: string): value is ReviewOutcome {
	return REVIEW_OUTCOMES.includes(value);
}

/**
 * The pull request a failed publication belongs to. When `resolve-pr` failed it is unknown, so it
 * is found again from the event's head, best effort.
 */
async function failedPublicationPullRequest(options: {
	token: string;
	repository: string;
}): Promise<number | undefined> {
	const { run, headBranch } = eventHead();
	if (
		!isComparisonEvent(run.event) ||
		headBranch === '' ||
		!REPOSITORY_PATTERN.test(run.headRepository)
	) {
		return undefined;
	}
	try {
		const decision = await findPullRequest({ ...options, headBranch, run });
		return decision.publish ? decision.number : undefined;
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		info(`Could not find the pull request for ${run.headSha}: ${reason}`);
		return undefined;
	}
}

async function review() {
	const outcome = requireEnv('OUTCOME');
	if (!isReviewOutcome(outcome)) {
		fail(`OUTCOME must be one of ${REVIEW_OUTCOMES.join(', ')}, not ${JSON.stringify(outcome)}.`);
	}
	const githubToken = requireEnv('GITHUB_TOKEN');
	const appToken = requireEnv('APP_TOKEN');
	const appSlug = requireEnv('APP_SLUG');
	if (!APP_SLUG_PATTERN.test(appSlug)) fail('APP_SLUG is not a GitHub App slug.');
	const repository = requireRepository();
	const appUrl = requireEnv('APP_URL');
	const headSha = requireEnv('HEAD_SHA');
	if (!SHA_PATTERN.test(headSha)) fail('HEAD_SHA must be a 40-character commit SHA.');
	const runId = requirePositiveInteger(process.env.RUN_ID, 'RUN_ID');
	const runAttempt = requirePositiveInteger(process.env.RUN_ATTEMPT, 'RUN_ATTEMPT');

	const existing = await findAppCheckRun({ appSlug, appToken, headSha, repository });

	// A failed publication, perhaps from before `resolve-pr` ran, may be for an older comparison
	// than the result already recorded. When the latest comparison cannot be read, the failure is
	// recorded anyway, so it fails closed.
	if (outcome === 'publish-failed') {
		const latest = await fetchLatestComparison({ headSha, repository, token: githubToken }).catch(
			(error: unknown) => {
				const reason = error instanceof Error ? error.message : String(error);
				info(`Could not read the latest comparison for ${headSha}: ${reason}`);
				return undefined;
			},
		);
		if (isSupersededFailure({ latest, recorded: existing, runAttempt, runId })) {
			info(
				`Run ${runId} attempt ${runAttempt} is older than run ${latest?.id} attempt ${latest?.run_attempt}, which ${CHECK_NAME} already records. Nothing to record.`,
			);
			return;
		}
	}

	// Only a failed publication may run without a resolved pull request: `resolve-pr` itself may
	// have failed. It is then recorded only on a commit the App already checks or that is still an
	// open pull request's head.
	let pullRequest: number | undefined;
	if (outcome === 'publish-failed' && (process.env.PR_NUMBER ?? '') === '') {
		pullRequest = await failedPublicationPullRequest({ repository, token: githubToken });
		if (!canRecordFailedPublication({ pullRequest, recorded: existing })) {
			info(
				`${headSha} has no ${CHECK_NAME} check run and no open pull request. Nothing to record.`,
			);
			return;
		}
	} else {
		pullRequest = requirePositiveInteger(process.env.PR_NUMBER, 'PR_NUMBER');
	}

	if (
		outcome === 'pending' &&
		isAlreadyRecorded({ outcome, recorded: existing, runAttempt, runId })
	) {
		info(`${CHECK_NAME} check run ${existing?.id} already records run ${runId} as comparing.`);
		return;
	}

	let summary: PublishedSummary | undefined;
	if (outcome === 'report') {
		// This file is the output of `prepare`, not artefact content.
		summary = JSON.parse(await readFile(path.resolve(requireEnv('SUMMARY_FILE')), 'utf8'));
		if (
			summary === undefined ||
			summary.meta.pullRequest !== pullRequest ||
			summary.meta.headSha !== headSha
		) {
			fail('The prepared summary does not match PR_NUMBER and HEAD_SHA.');
		}
		if (summary.meta.runId !== runId || summary.meta.runAttempt !== runAttempt) {
			fail('The prepared summary does not match RUN_ID and RUN_ATTEMPT.');
		}
	}

	// Verify the pull request head before publishing a report or recording a skip.
	const differing = summary?.results.length ?? 0;
	const infrastructureFiles =
		pullRequest !== undefined && (outcome === 'report' || outcome === 'skipped')
			? await pullInfrastructureChanges({ headSha, pullRequest, repository, token: githubToken })
			: [];

	const recordedBaseline = summary === undefined ? null : baselineOf(summary.meta);
	// Checked at record time: a newer baseline may have finished while the comparison ran.
	const { baselineCurrent, baselineSha } =
		recordedBaseline === null
			? { baselineCurrent: false, baselineSha: null }
			: checkRecordedBaseline({
					...(await readRecordedBaseline(githubToken, repository, recordedBaseline.runId)),
					newest: await fetchNewestBaseline(githubToken, repository),
					recorded: recordedBaseline,
					repository,
				});
	const { failure, kind, reasons } = decideReview({
		baselineCurrent,
		baselineSha,
		differing,
		infrastructureFiles,
		outcome,
	});
	// The attempt the comparison recorded, which `checkRecordedBaseline` compared with the API's.
	const state: CheckState = {
		baselineRunAttempt: recordedBaseline?.runAttempt ?? null,
		baselineRunId: recordedBaseline?.runId ?? null,
		baselineSha,
		kind,
		reasons,
		runAttempt,
		runId,
		v: 1,
	};

	// The reads above can take minutes, and a re-run or a newer run may have started meanwhile. A
	// failed publication keeps its own rule above, so it is still recorded when this read would fail.
	if (outcome !== 'publish-failed') {
		const revalidation = await revalidateComparison({
			read: () => fetchLatestComparison({ headSha, repository, token: githubToken }),
			runAttempt,
			runId,
		});
		if (!revalidation.write) {
			info(`Nothing recorded. ${revalidation.reason}`);
			return;
		}
	}

	// Read again for the same reason: the write keeps history added since the first read.
	const current = await findAppCheckRun({ appSlug, appToken, headSha, repository });
	const payload = checkRunPayload({
		appUrl,
		failure,
		headSha,
		infrastructureFiles,
		now: new Date(),
		previousText: current?.output?.text,
		pullRequest,
		repository,
		state,
		summary,
		updatesExisting: current !== undefined,
	});
	if (current === undefined) {
		await githubRequest({
			body: payload,
			method: 'POST',
			token: appToken,
			url: `https://api.github.com/repos/${repository}/check-runs`,
		});
		info(`Created the ${CHECK_NAME} check run for ${headSha}: ${payload.output.title}.`);
	} else {
		const { head_sha: _headSha, ...update } = payload;
		await githubRequest({
			body: update,
			method: 'PATCH',
			token: appToken,
			url: `https://api.github.com/repos/${repository}/check-runs/${current.id}`,
		});
		info(`Updated ${CHECK_NAME} check run ${current.id} for ${headSha}: ${payload.output.title}.`);
	}

	if (pullRequest === undefined) {
		info('The pull request is unknown, so no comment is updated.');
		return;
	}

	const comments = await listComments(appToken, repository, pullRequest);
	const sticky = findStickyComment(comments, `${appSlug}[bot]`);

	let body: string | undefined;
	if (kind === 'pending') {
		// Only the status changes, so the report the comment describes stays linked.
		body =
			sticky === undefined ? undefined : replaceCommentStatus(sticky.body ?? '', statusText(kind));
		await writeStepSummary(`**Status:** ${statusText(kind)}\n`);
	} else {
		body = commentMarkdown({
			appUrl,
			failure,
			headSha,
			infrastructureFiles,
			kind,
			pullRequest,
			summary,
		});
		await writeStepSummary(body);
	}

	const action =
		body === undefined ? { type: 'skip' as const } : decideCommentAction(kind, sticky?.id);
	switch (action.type) {
		case 'skip':
			info('No comment to create or update.');
			break;
		case 'create':
			await githubRequest({
				body: { body },
				method: 'POST',
				token: appToken,
				url: `https://api.github.com/repos/${repository}/issues/${pullRequest}/comments`,
			});
			info(`Created the visual review comment on pull request #${pullRequest}.`);
			break;
		case 'update':
			await githubRequest({
				body: { body },
				method: 'PATCH',
				token: appToken,
				url: `https://api.github.com/repos/${repository}/issues/comments/${action.commentId}`,
			});
			info(`Updated visual review comment ${action.commentId}.`);
			break;
	}
}

/** Open pull requests, newest first, up to {@link MAX_SWEPT_PULL_PAGES} pages. */
async function listOpenPulls(token: string, repository: string) {
	const pulls: Array<PullRequestCandidate> = [];
	for (let page = 1; page <= MAX_SWEPT_PULL_PAGES; page += 1) {
		const url = new URL(`https://api.github.com/repos/${repository}/pulls`);
		url.searchParams.set('state', 'open');
		url.searchParams.set('per_page', String(API_PAGE_SIZE));
		url.searchParams.set('page', String(page));
		// Sequential: each page decides whether another one exists.
		// oxlint-disable-next-line no-await-in-loop
		const batch = await githubRequest<Array<PullRequestCandidate>>({ token, url });
		pulls.push(...batch);
		if (batch.length < API_PAGE_SIZE) break;
	}
	return pulls;
}

/** The workflow files a dispatched comparison runs from the pull request's own branch. */
const COMPARISON_WORKFLOW_PATHS = [
	'.github/workflows/visual-regression.yml',
	'.github/workflows/visual-image.yml',
];

async function workflowBlobs(options: { token: string; repository: string; ref: string }) {
	const { token, repository, ref } = options;
	const blobs: Array<string> = [];
	for (const file of COMPARISON_WORKFLOW_PATHS) {
		const url = new URL(`https://api.github.com/repos/${repository}/contents/${file}`);
		url.searchParams.set('ref', ref);
		// Sequential: two small requests.
		// oxlint-disable-next-line no-await-in-loop
		const { sha } = await githubRequest<{ sha: string }>({ token, url });
		blobs.push(sha);
	}
	return blobs.join(' ');
}

/**
 * Whether a comparison can be dispatched for a pull request: it is from this repository, so its
 * branch can be a dispatch ref, and its branch holds the same comparison workflow files as `main`.
 * A dispatch runs the workflow from the ref, so an older branch would compare without merging
 * `main`. Those wait for a push, which Renovate makes when it rebases.
 */
async function canDispatchComparison(options: {
	token: string;
	repository: string;
	pull: PullRequestCandidate;
	mainWorkflows: string;
}) {
	const { token, repository, pull } = options;
	if (pull.head.repo?.full_name !== repository || !pull.head.ref) return false;
	return (await workflowBlobs({ ref: pull.head.sha, repository, token })) === options.mainWorkflows;
}

/**
 * Starts `Visual regression` on the pull request's own branch with a `workflow_dispatch`. The run's
 * commit is the pull request's head, so the publisher, the sweep, and the review app find it as the
 * latest comparison, exactly like a `pull_request` run. The workflow merges current `main` into the
 * checkout itself, which a re-run cannot do, because it reuses GitHub's old merge commit. No pull
 * request is closed or edited, so Renovate and watchers see nothing. The workflow token dispatches,
 * and its dispatches start workflows. The run takes the head the files were checked at as an input
 * and aborts when the branch has moved. The sweep runs only on a baseline run, a schedule, and a
 * dispatch of itself, never on a comparison, so this cannot start it again.
 */
async function dispatchComparison(options: {
	token: string;
	repository: string;
	branch: string;
	/** The head the workflow files were checked at. The run aborts when the branch has moved. */
	sha: string;
}) {
	await githubRequest({
		body: { inputs: { 'expected-sha': options.sha }, ref: options.branch },
		method: 'POST',
		token: options.token,
		url: `https://api.github.com/repos/${options.repository}/actions/workflows/${COMPARISON_WORKFLOW_FILE}/dispatches`,
	});
}

/** Applies {@link planSweep} to one open pull request's check run. */
async function sweepPull(options: {
	/** Comparisons this sweep may still start. Decremented when one starts. */
	budget: { recompares: number };
	/** The blob SHAs of the comparison workflow files on `main`. */
	mainWorkflows: string;
	githubToken: string;
	appToken: string;
	appSlug: string;
	repository: string;
	newestBaseline: BaselineRun | undefined;
	pull: PullRequestCandidate;
}) {
	const { budget, githubToken, appToken, appSlug, repository, pull, mainWorkflows } = options;
	const recompare = async () => {
		if (budget.recompares <= 0) {
			info(`#${pull.number}: the comparison cap is reached. The next sweep starts it.`);
			return;
		}
		// A failed dispatch throws, which fails the sweep, and spends none of the cap, so a
		// persistent failure such as a missing permission cannot starve later pull requests.
		await dispatchComparison({
			branch: pull.head.ref ?? '',
			repository,
			sha: headSha,
			token: githubToken,
		});
		budget.recompares -= 1;
		info(`#${pull.number}: dispatched a comparison against the current baseline.`);
	};
	const headSha = pull.head.sha;
	if (!SHA_PATTERN.test(headSha)) throw new Error('GitHub returned an invalid head SHA.');
	if (!Number.isSafeInteger(pull.number) || pull.number <= 0) {
		throw new Error('GitHub returned an invalid pull request number.');
	}

	const existing = await findAppCheckRun({ appSlug, appToken, headSha, repository });
	const state = recordedState(existing);
	if (existing === undefined || state === undefined) return;

	const planOptions = {
		conclusion: existing.conclusion,
		latest: await fetchLatestComparison({ headSha, repository, token: githubToken }),
		newestBaseline: options.newestBaseline,
		now: new Date(),
		state,
		title: existing.output?.title,
	};
	let plan = planSweep(planOptions);
	// Only a plan that would dispatch needs the pull request's branch checked.
	if (
		(plan.action === 'recompare' || (plan.action === 'write' && plan.recompare === true)) &&
		!(await canDispatchComparison({ mainWorkflows, pull, repository, token: githubToken }))
	) {
		plan = planSweep({ ...planOptions, canDispatch: false });
	}
	if (plan.action === 'none') {
		info(`#${pull.number}: ${plan.reason}`);
		return;
	}
	if (plan.action === 'recompare') {
		info(`#${pull.number}: ${plan.reason}`);
		await recompare();
		return;
	}

	const checkRunUrl = `https://api.github.com/repos/${repository}/check-runs/${existing.id}`;
	const result = await writeSweepPresentation({
		now: () => new Date(),
		planned: existing,
		presentation: plan,
		request: (request) => {
			return githubRequest<ExistingCheckRun>({ ...request, token: appToken, url: checkRunUrl });
		},
	});
	if (!result.written) {
		info(`#${pull.number}: ${result.reason} The next sweep plans again.`);
		return;
	}
	info(`#${pull.number}: updated ${CHECK_NAME} check run ${existing.id}: ${result.title}.`);
	// The publication that landed in between writes its own comment.
	if (result.restored) return;

	const updateComment = async () => {
		// Only the status changes, so the comment keeps describing the report it links to.
		const comments = await listComments(appToken, repository, pull.number);
		const sticky = findStickyComment(comments, `${appSlug}[bot]`);
		const body =
			sticky === undefined ? undefined : replaceCommentStatus(sticky.body ?? '', result.title);
		if (sticky === undefined || body === undefined) return;
		await githubRequest({
			body: { body },
			method: 'PATCH',
			token: appToken,
			url: `https://api.github.com/repos/${repository}/issues/comments/${sticky.id}`,
		});
		info(`#${pull.number}: updated visual review comment ${sticky.id}.`);
	};
	await updateComment();
	// The check run already reads `Comparing`, so starting the comparison only now means no pass
	// describes the old baseline while the new one runs. A comparison the cap leaves unstarted is
	// planned again by the next sweep.
	if (plan.recompare === true) await recompare();
}

/**
 * Stops each open pull request's passing check run that no longer describes its latest comparison
 * against the current baseline: it fails one whose publication was lost, and for a stale baseline it
 * reads `Comparing` and starts a new comparison, at most {@link MAX_RECOMPARES_PER_SWEEP} per run.
 * It changes how a check run reads and never its record, so it cannot replace a result the
 * publisher wrote.
 */
async function sweep() {
	const githubToken = requireEnv('GITHUB_TOKEN');
	const appToken = requireEnv('APP_TOKEN');
	const appSlug = requireEnv('APP_SLUG');
	if (!APP_SLUG_PATTERN.test(appSlug)) fail('APP_SLUG is not a GitHub App slug.');
	const repository = requireRepository();

	// Read once, before any write. If it fails, the sweep fails without writing.
	const newestBaseline = await fetchNewestBaseline(githubToken, repository);
	const pulls = await listOpenPulls(githubToken, repository);

	const budget = { recompares: MAX_RECOMPARES_PER_SWEEP };
	const mainWorkflows = await workflowBlobs({
		ref: BASELINE_BRANCH,
		repository,
		token: githubToken,
	});
	let failures = 0;
	for (const pull of pulls) {
		try {
			// Sequential: a few requests per pull request stay well inside the rate limits.
			// oxlint-disable-next-line no-await-in-loop
			await sweepPull({
				appSlug,
				appToken,
				budget,
				githubToken,
				mainWorkflows,
				newestBaseline,
				pull,
				repository,
			});
		} catch (error) {
			failures += 1;
			const reason = error instanceof Error ? error.message : String(error);
			process.stderr.write(`#${pull.number}: ${reason}\n`);
		}
	}
	info(`Swept ${pulls.length} open pull request(s).`);
	if (failures > 0) fail(`${failures} pull request(s) could not be swept.`);
}

const entry = process.argv[1];
const isCli = entry !== undefined && import.meta.url === pathToFileURL(path.resolve(entry)).href;

if (isCli) {
	const [command, ...args] = process.argv.slice(2).filter((arg) => arg !== '--');

	try {
		switch (command) {
			case 'resolve-pr':
				await resolvePr();
				break;
			case 'prepare':
				await prepare(args[0], args[1]);
				break;
			case 'review':
				await review();
				break;
			case 'sweep':
				await sweep();
				break;
			case undefined:
				fail('Usage: visual-review <resolve-pr|prepare|review|sweep>');
				break;
			default:
				fail(`Unknown command: ${command}`);
		}
	} catch (error) {
		fail(error instanceof Error ? error.message : String(error));
	}
}
