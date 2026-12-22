// Visual review publishing helpers. Subcommands keep the YAML thin without a CI framework:
//   resolve-pr — find the open pull request for a finished comparison, and decide what to report
//                from that commit's latest comparison, whichever event arrived
//   prepare    — rebuild a publishable site from the untrusted visual-regression-diff artefact,
//                in a deploy directory it creates itself
//   report     — post the `visual-changes` check run on the commit and update the one pull request
//                comment, both with the workflow token
//
// The publish workflow runs this file with plain `node` and no install, so it imports Node
// built-ins only. `prepare` runs in a job with secrets beside an artefact produced by pull request
// code. Treat every byte of that artefact as hostile.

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
	head: { sha: string; repo: { full_name: string } | null };
};

export type PublishDecision =
	| { publish: true; number: number }
	| { publish: false; reason: string };

export type IssueComment = {
	id: number;
	body?: string | null;
	user: { login: string } | null;
};

/** What a finished Visual regression run means for the pull request. */
type RunOutcome =
	/** The comparison ran and uploaded a report. */
	| 'report'
	/** The `compare` job was skipped, because nothing visual could have changed. */
	| 'skipped'
	/** The run ended without a comparison to report. */
	| 'failed'
	| 'cancelled';

/**
 * What `report` posts. `publish-failed` comes from the workflow, not the run: the job that publishes
 * the report failed or was cancelled, so the report may be missing or out of date.
 */
type ReportOutcome = RunOutcome | 'publish-failed';

type CheckConclusion = 'failure' | 'neutral' | 'skipped' | 'success';

/** The newest `Visual regression` pull request run for a commit, from the GitHub API. */
type LatestComparison = {
	id: number;
	run_attempt: number;
	status?: string | null;
	conclusion?: string | null;
};

/** The baseline a comparison recorded in `baseline.json`: the exact run attempt and artefact. */
export type RecordedBaseline = { runId: number; runAttempt: number; artifactId: number };

/** Hidden first line of the one comment this script owns on a pull request. */
const COMMENT_MARKER = '<!-- luke-ui-visual-review -->';

/** The account the workflow token posts as. */
const COMMENT_AUTHOR = 'github-actions[bot]';

/**
 * A GitHub App whose comment may still be on an open pull request. This script deletes that comment
 * once it has posted its own, so a pull request keeps one comment.
 */
const PREVIOUS_COMMENT_AUTHOR = 'luke-ui-visual-review[bot]';

/** The informational check run. The `visual-regression` job is the gate. */
const CHECK_NAME = 'visual-changes';

/** GitHub allows 65,535 characters in a check run summary and 65,536 in a comment. */
const MAX_BODY_CHARS = 65_000;

/**
 * The most captures the check and comment list. The suite has about 210, and the published report
 * lists any past this limit.
 */
const MAX_LISTED_CAPTURES = 300;

/** A longer list than this starts collapsed. */
const MAX_OPEN_CAPTURES = 30;

/** Also bounds how many results the artefact can list, since each one costs bytes. */
export const MAX_SUMMARY_BYTES = 5 * 1024 * 1024;

/** Cloudflare Pages rejects files over 25 MiB. Stay clear of that limit. */
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

/**
 * Cloudflare Pages allows 20,000 files in one deployment. The suite has about 210 captures, so
 * a report where every one changed is under 1,000 files.
 */
export const MAX_PUBLISHED_FILES = 3_000;

/**
 * Budget for one report. The whole capture set is about 11 MB and a report where every capture
 * changed is about 35 MB, so this only stops an artefact built to waste storage and upload time.
 */
export const MAX_PUBLISHED_BYTES = 300 * 1024 * 1024;

const DIFF_ARTIFACT_NAME = 'visual-regression-diff';
const SUMMARY_FILE = 'summary.json';
const BASELINE_FILE = 'baseline.json';
const MAX_BASELINE_BYTES = 1024;
const BASELINE_BRANCH = 'main';
const COMPARISON_WORKFLOW_FILE = 'visual-regression.yml';
const COMPARE_JOB_NAME = 'compare';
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

const PUBLISHED_STATUSES = [
	'changed',
	'added',
	'removed',
] as const satisfies ReadonlyArray<PublishedStatus>;

/** The PNGs each status publishes. Nothing else is ever copied out of the artefact. */
const IMAGE_KINDS: Record<PublishedStatus, ReadonlyArray<ImageKind>> = {
	added: ['actual'],
	changed: ['expected', 'actual', 'diff'],
	removed: ['expected'],
};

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
	if (run.event !== 'pull_request') {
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
 * this only proves the shape. A run with no file, or with a file that names only the run,
 * recorded no exact baseline and gets `null`.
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
 * Decides what a finished Visual regression run means. A successful run skipped comparing only when
 * its `compare` job was skipped. A `compare` job that succeeded without uploading a report did not
 * finish comparing, so a missing artefact alone never reads as a skip. Every other conclusion,
 * including any GitHub adds later, is a run without a comparison, so it fails.
 */
function decideRunOutcome(options: {
	conclusion: string | null | undefined;
	/** The conclusion of the run attempt's `compare` job, or `undefined` when it has none. */
	compareConclusion: string | null | undefined;
	hasArtifact: boolean;
}): RunOutcome {
	switch (options.conclusion) {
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

/** Cuts text to `max` characters, saying so at the end. */
function capText(text: string, max: number): string {
	if (text.length <= max) return text;
	const note = '\n\n(Truncated.)\n';
	return `${text.slice(0, max - note.length)}${note}`;
}

function plural(count: number, noun: string): string {
	return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** `12 captures changed`, or `8 captures differ: 3 changed, 5 added` when the statuses are mixed. */
function differencesTitle(counts: Record<VisualStatus, number>): string {
	const present = PUBLISHED_STATUSES.filter((status) => counts[status] > 0);
	const total = present.reduce((sum, status) => sum + counts[status], 0);
	const [only] = present;
	if (present.length === 1 && only !== undefined) return `${plural(total, 'capture')} ${only}`;
	const parts = present.map((status) => `${counts[status]} ${status}`).join(', ');
	return `${plural(total, 'capture')} differ: ${parts}`;
}

/** Each capture that differs, by component and status, linked to its place in the report. */
function captureList(results: ReadonlyArray<PublishedResult>, reportUrl: string): Array<string> {
	const listed = results.slice(0, MAX_LISTED_CAPTURES);
	const components = new Map<string, Array<PublishedResult>>();
	for (const result of listed) {
		const [component = ''] = result.id.split('/');
		const captures = components.get(component);
		if (captures) captures.push(result);
		else components.set(component, [result]);
	}

	const lines: Array<string> = [];
	for (const [component, captures] of components) {
		lines.push(`**${component}**`, '');
		for (const status of PUBLISHED_STATUSES) {
			const links = captures
				.filter((capture) => capture.status === status)
				.map(({ id }) => {
					const name = id.slice(component.length + 1);
					return `[\`${name}\`](${reportUrl}&capture=${encodeURIComponent(id)})`;
				});
			if (links.length > 0) lines.push(`- ${status}: ${links.join(', ')}`);
		}
		lines.push('');
	}
	const more = results.length - listed.length;
	if (more > 0) lines.push(`The report lists ${more} more.`, '');
	if (results.length <= MAX_OPEN_CAPTURES) return lines;
	const summary = `${plural(results.length, 'capture')} in ${plural(components.size, 'component')}`;
	return ['<details>', `<summary>${summary}</summary>`, '', ...lines, '</details>', ''];
}

type Report = {
	conclusion: CheckConclusion;
	title: string;
	/** Markdown shared by the check run and the comment, starting with the title. */
	body: string;
};

/**
 * How one outcome reads. Differences are neutral, because they are for a reviewer to look at, not a
 * failure. The check fails only when the comparison or its report broke or was cancelled.
 */
function describeOutcome(options: {
	outcome: ReportOutcome;
	headSha: string;
	/** Unknown only when publishing failed before the pull request was found. */
	pullRequest: number | undefined;
	repository: string;
	runId: number;
	runAttempt: number;
	/** Present when `outcome` is `report`. */
	summary: PublishedSummary | undefined;
	/** Commits on `main` that the branch lacks, or `undefined` when GitHub did not say. */
	behindBy: number | undefined;
	appUrl: string;
}): Report {
	const { outcome, pullRequest, summary, behindBy } = options;
	const reportUrl = `${requireHttpsOrigin(options.appUrl, 'APP_URL')}/?pr=${pullRequest}`;
	const runsUrl = `https://github.com/${options.repository}/actions/runs`;
	const run = `[Comparison run ${options.runId}](${runsUrl}/${options.runId}) (attempt ${options.runAttempt})`;
	const commit = `\`${options.headSha.slice(0, SHORT_SHA_LENGTH)}\``;

	const failed = (title: string, remedy: string): Report => {
		return {
			body: `**${title}** at ${commit}.\n\n${remedy}\n\n${run}.\n`,
			conclusion: 'failure',
			title,
		};
	};

	switch (outcome) {
		case 'failed':
			return failed(
				'Comparison did not finish',
				'Screenshots were not compared. Fix the failed job, or re-run it.',
			);
		case 'cancelled':
			return failed(
				'Comparison was cancelled',
				'Screenshots were not compared. Re-run `Visual regression`.',
			);
		case 'publish-failed':
			return failed(
				'Publishing the report failed',
				'The report is missing or out of date. Re-run `Visual regression` to publish it again.',
			);
		case 'skipped': {
			const title = 'No comparison needed';
			return {
				body: `**${title}** at ${commit}. This pull request changes only documentation that no capture renders.\n\n${run}.\n`,
				conclusion: 'skipped',
				title,
			};
		}
		case 'report':
			break;
	}

	if (summary === undefined) throw new Error('A report needs its summary.');
	const { counts, meta, results } = summary;
	const hasDifferences = results.length > 0;
	const title = hasDifferences ? differencesTitle(counts) : 'No visual changes';
	const lines = [`**${title}** at ${commit}. **[Open the report](${reportUrl})**`, ''];
	if (hasDifferences) {
		if (behindBy === undefined) {
			lines.push('GitHub did not say whether this branch is behind `main`.', '');
		} else if (behindBy > 0) {
			lines.push(
				`**This branch is ${plural(behindBy, 'commit')} behind \`main\`**, so changes merged there can appear in this diff. Update the branch to rule them out.`,
				'',
			);
		}
		lines.push(...captureList(results, reportUrl));
	}
	const baseline =
		meta.baselineRunId === null
			? ''
			: ` against [baseline run ${meta.baselineRunId}](${runsUrl}/${meta.baselineRunId})`;
	lines.push(`${plural(counts.unchanged, 'capture')} unchanged. ${run}${baseline}.`, '');
	return {
		body: lines.join('\n'),
		conclusion: hasDifferences ? 'neutral' : 'success',
		title,
	};
}

/** The first comment from `author` that starts with the marker, so a quoted marker never counts. */
function findReportComment(
	comments: ReadonlyArray<IssueComment>,
	author: string,
): IssueComment | undefined {
	return comments.find((candidate) => {
		return candidate.user?.login === author && (candidate.body ?? '').startsWith(COMMENT_MARKER);
	});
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

async function githubRequest(options: {
	token: string;
	url: URL | string;
	method?: 'DELETE' | 'GET' | 'PATCH' | 'POST';
	body?: unknown;
}): Promise<Response> {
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
	return response;
}

async function githubGet<T>(token: string, url: URL | string): Promise<T> {
	const response = await githubRequest({ token, url });
	return (await response.json()) as T;
}

async function doNotPublish(reason: string) {
	info(`Nothing to publish: ${reason}`);
	await writeOutput('publish', false);
	await writeOutput('outcome', 'none');
}

/**
 * The latest comparison for a commit: the newest `Visual regression` pull request run for it. A
 * re-run keeps the run id and raises `run_attempt` as soon as it is requested.
 */
async function fetchLatestComparison(options: {
	token: string;
	repository: string;
	headSha: string;
}): Promise<LatestComparison | undefined> {
	const { token, repository, headSha } = options;
	const url = new URL(
		`https://api.github.com/repos/${repository}/actions/workflows/${COMPARISON_WORKFLOW_FILE}/runs`,
	);
	url.searchParams.set('head_sha', headSha);
	url.searchParams.set('event', 'pull_request');
	url.searchParams.set('per_page', '1');
	const { workflow_runs: runs } = await githubGet<{ workflow_runs: Array<LatestComparison> }>(
		token,
		url,
	);
	return runs[0];
}

/**
 * Resolves the pull request for the event's commit, then decides from that commit's latest
 * comparison, whichever event started this workflow.
 */
async function resolvePr() {
	const headBranch = process.env.HEAD_BRANCH ?? '';
	const run: WorkflowRunHead = {
		event: process.env.RUN_EVENT ?? '',
		headRepository: process.env.HEAD_REPOSITORY ?? '',
		headSha: process.env.HEAD_SHA ?? '',
	};
	if (!SHA_PATTERN.test(run.headSha)) fail('HEAD_SHA must be a 40-character commit SHA.');
	if (headBranch === '' || !REPOSITORY_PATTERN.test(run.headRepository)) {
		// A deleted fork leaves the run without a head repository.
		await doNotPublish('The run has no head branch or head repository.');
		return;
	}

	const token = requireEnv('GITHUB_TOKEN');
	const repository = requireRepository();

	// The pull request's head must still be the event's commit. A run that a newer commit cancelled
	// reports nothing, and the newer commit's own run reports instead.
	const pullsUrl = new URL(`https://api.github.com/repos/${repository}/pulls`);
	pullsUrl.searchParams.set('state', 'open');
	pullsUrl.searchParams.set('head', `${run.headRepository.split('/')[0]}:${headBranch}`);
	pullsUrl.searchParams.set('per_page', String(API_PAGE_SIZE));
	const decision = decidePublish(
		run,
		await githubGet<Array<PullRequestCandidate>>(token, pullsUrl),
	);
	if (!decision.publish) {
		await doNotPublish(decision.reason);
		return;
	}

	const latest = await fetchLatestComparison({ headSha: run.headSha, repository, token });
	if (latest === undefined) {
		await doNotPublish('The commit has no Visual regression pull request run.');
		return;
	}
	if (latest.status !== 'completed') {
		await doNotPublish(`Run ${latest.id} is not finished. It reports when it completes.`);
		return;
	}
	if (latest.conclusion === 'action_required') {
		await doNotPublish(`Run ${latest.id} waits for a maintainer to approve it.`);
		return;
	}
	// Both are written to GITHUB_OUTPUT and into links, so prove their shape.
	const runId = requirePositiveInteger(String(latest.id), 'The run id');
	const runAttempt = requirePositiveInteger(String(latest.run_attempt), 'The run attempt');

	let compareConclusion: string | null | undefined;
	let hasArtifact = false;
	if (latest.conclusion === 'success') {
		// Only the `compare` job says whether the run skipped comparing. A missing artefact alone
		// could also mean a comparison that never uploaded its report.
		const jobsUrl = new URL(
			`https://api.github.com/repos/${repository}/actions/runs/${runId}/attempts/${runAttempt}/jobs`,
		);
		jobsUrl.searchParams.set('per_page', String(API_PAGE_SIZE));
		const { jobs } = await githubGet<{
			jobs: Array<{ name: string; conclusion: string | null }>;
		}>(token, jobsUrl);
		compareConclusion = jobs.find((job) => job.name === COMPARE_JOB_NAME)?.conclusion;

		if (compareConclusion === 'success') {
			const artifactsUrl = new URL(
				`https://api.github.com/repos/${repository}/actions/runs/${runId}/artifacts`,
			);
			artifactsUrl.searchParams.set('name', DIFF_ARTIFACT_NAME);
			const artifacts = await githubGet<{ total_count: number }>(token, artifactsUrl);
			hasArtifact = artifacts.total_count > 0;
		}
	}

	const outcome = decideRunOutcome({
		compareConclusion,
		conclusion: latest.conclusion,
		hasArtifact,
	});
	info(
		`Pull request #${decision.number} at ${run.headSha}: run ${runId} attempt ${runAttempt} is ${outcome}.`,
	);
	await writeOutput('number', decision.number);
	await writeOutput('sha', run.headSha);
	await writeOutput('run-id', runId);
	await writeOutput('run-attempt', runAttempt);
	await writeOutput('outcome', outcome);
	await writeOutput('publish', outcome === 'report');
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
		const batch = await githubGet<Array<IssueComment>>(token, url);
		comments.push(...batch);
		if (batch.length < API_PAGE_SIZE) break;
	}
	return comments;
}

/** How many commits `main` has that `headSha` lacks. A failed read leaves the report without it. */
async function fetchBehindBy(options: {
	token: string;
	repository: string;
	headSha: string;
}): Promise<number | undefined> {
	const { token, repository, headSha } = options;
	const url = `https://api.github.com/repos/${repository}/compare/${BASELINE_BRANCH}...${headSha}?per_page=1`;
	try {
		const { behind_by: behindBy } = await githubGet<{ behind_by: number }>(token, url);
		return Number.isSafeInteger(behindBy) ? behindBy : undefined;
	} catch (error) {
		info(`Could not compare with ${BASELINE_BRANCH}: ${errorMessage(error)}`);
		return undefined;
	}
}

const REPORT_OUTCOMES: ReadonlyArray<string> = [
	'report',
	'skipped',
	'failed',
	'cancelled',
	'publish-failed',
] satisfies ReadonlyArray<ReportOutcome>;

function isReportOutcome(value: string): value is ReportOutcome {
	return REPORT_OUTCOMES.includes(value);
}

/** Reads the summary `prepare` validated and wrote, and checks that it is for this run. */
async function readPreparedSummary(expected: {
	headSha: string;
	pullRequest: number | undefined;
	runAttempt: number;
	runId: number;
}): Promise<PublishedSummary> {
	const file = path.resolve(requireEnv('SUMMARY_FILE'));
	const summary = JSON.parse(await readFile(file, 'utf8')) as PublishedSummary;
	const { headSha, pullRequest, runAttempt, runId } = summary.meta;
	if (
		headSha !== expected.headSha ||
		pullRequest !== expected.pullRequest ||
		runAttempt !== expected.runAttempt ||
		runId !== expected.runId
	) {
		fail('The prepared summary is for another comparison.');
	}
	return summary;
}

async function report() {
	const outcome = requireEnv('OUTCOME');
	if (!isReportOutcome(outcome)) {
		fail(`OUTCOME must be one of ${REPORT_OUTCOMES.join(', ')}, not ${JSON.stringify(outcome)}.`);
	}
	const token = requireEnv('GITHUB_TOKEN');
	const repository = requireRepository();
	const headSha = requireEnv('HEAD_SHA');
	if (!SHA_PATTERN.test(headSha)) fail('HEAD_SHA must be a 40-character commit SHA.');
	const runId = requirePositiveInteger(process.env.RUN_ID, 'RUN_ID');
	const runAttempt = requirePositiveInteger(process.env.RUN_ATTEMPT, 'RUN_ATTEMPT');
	// Publishing can fail before `resolve-pr` found the pull request. The check still says so.
	const pullRequest =
		outcome === 'publish-failed' && (process.env.PR_NUMBER ?? '') === ''
			? undefined
			: requirePositiveInteger(process.env.PR_NUMBER, 'PR_NUMBER');

	const summary =
		outcome === 'report'
			? await readPreparedSummary({ headSha, pullRequest, runAttempt, runId })
			: undefined;
	const { body, conclusion, title } = describeOutcome({
		appUrl: requireEnv('APP_URL'),
		behindBy:
			summary !== undefined && summary.results.length > 0
				? await fetchBehindBy({ headSha, repository, token })
				: undefined,
		headSha,
		outcome,
		pullRequest,
		repository,
		runAttempt,
		runId,
		summary,
	});

	const latest = await fetchLatestComparison({ headSha, repository, token });
	if (latest?.id !== runId || latest.run_attempt !== runAttempt) {
		info('The comparison is stale, so no report is posted.');
		return;
	}
	if (pullRequest !== undefined) {
		const pull = await githubGet<{ state: string; head: { sha: string } }>(
			token,
			`https://api.github.com/repos/${repository}/pulls/${pullRequest}`,
		);
		if (pull.state !== 'open' || pull.head.sha !== headSha) {
			info('The pull request is closed or has a newer head, so no report is posted.');
			return;
		}
	}

	// Always a new check run. GitHub shows the newest one with a name, and can refuse the workflow
	// token's update of an existing one. It also replaces `details_url` on a check run the workflow
	// token creates, so the links are in the summary.
	await githubRequest({
		body: {
			completed_at: new Date().toISOString(),
			conclusion,
			head_sha: headSha,
			name: CHECK_NAME,
			output: { summary: capText(body, MAX_BODY_CHARS), title },
			status: 'completed',
		},
		method: 'POST',
		token,
		url: `https://api.github.com/repos/${repository}/check-runs`,
	});
	info(`Posted the ${CHECK_NAME} check run for ${headSha}: ${title} (${conclusion}).`);

	if (pullRequest === undefined) {
		info('The pull request is unknown, so no comment is updated.');
		return;
	}

	const comments = await listComments(token, repository, pullRequest);
	const existing = findReportComment(comments, COMMENT_AUTHOR);
	const previous = findReportComment(comments, PREVIOUS_COMMENT_AUTHOR);
	const hasDifferences = summary !== undefined && summary.results.length > 0;
	// A pull request that never changed a capture gets no comment. The check says enough.
	if (existing === undefined && previous === undefined && !hasDifferences) {
		info('No comment to create or update.');
		return;
	}

	const comment = capText(`${COMMENT_MARKER}\n## Visual changes\n\n${body}`, MAX_BODY_CHARS);
	const issuesUrl = `https://api.github.com/repos/${repository}/issues`;
	await githubRequest({
		body: { body: comment },
		method: existing === undefined ? 'POST' : 'PATCH',
		token,
		url:
			existing === undefined
				? `${issuesUrl}/${pullRequest}/comments`
				: `${issuesUrl}/comments/${existing.id}`,
	});
	info(
		`${existing === undefined ? 'Created' : 'Updated'} the comment on pull request #${pullRequest}.`,
	);

	if (previous === undefined) return;
	try {
		await githubRequest({
			method: 'DELETE',
			token,
			url: `${issuesUrl}/comments/${previous.id}`,
		});
		info(`Deleted comment ${previous.id} from ${PREVIOUS_COMMENT_AUTHOR}.`);
	} catch (error) {
		// The new comment is in place, so an old one left behind does not fail the report.
		info(
			`::warning title=Old visual review comment::Delete comment ${previous.id} on pull request #${pullRequest} by hand. ${errorMessage(error)}`,
		);
	}
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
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
			case 'report':
				await report();
				break;
			case undefined:
				fail('Usage: visual-review <resolve-pr|prepare|report>');
				break;
			default:
				fail(`Unknown command: ${command}`);
		}
	} catch (error) {
		fail(errorMessage(error));
	}
}
