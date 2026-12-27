/**
 * Runs the consumer evals. See `evals/README.md` for the commands.
 *
 * It calls the runner's API rather than its CLI, because the CLI reuses a cached result without
 * knowing that the packed packages changed. `runExperiment` always starts a fresh run.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
	DockerSandboxManager,
	getAgent,
	loadFixture,
	resolveConfig,
	runExperiment,
} from '@vercel/agent-eval';
import type { EvalRunData, Sandbox } from '@vercel/agent-eval';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { CheckResult } from '../grading/markers.js';
import {
	assembleFixture,
	evalsRoot,
	packPackages,
	providedFiles,
	REFERENCE_CLI,
} from './assemble.js';
import type { Condition, PackedPackages } from './assemble.js';
import { readGradingOutput, readGuidanceUse } from './evidence.js';
import { formatReport } from './report.js';
import type { RunRecord } from './report.js';
import { PROVIDED_FILES_CHECK, tasks } from './tasks.js';

/** The agent's own version and effort, held constant so runs from different days compare. */
const CLAUDE_CODE = '@anthropic-ai/claude-code@2.1.358';
const EFFORT = 'medium';
/** Covers both sandboxes: setup, the agent's work, a second setup, and grading. */
const TIMEOUT_SECONDS = 1800;

const COMMANDS = {
	experiment: { conditions: ['control', 'treatment'], taskNames: undefined, trials: 3 },
	smoke: { conditions: ['control', 'treatment'], taskNames: ['settings-form'], trials: 1 },
	validate: {
		conditions: ['known-good', 'known-bad', 'known-bypass'],
		taskNames: undefined,
		trials: 1,
	},
} satisfies Record<
	string,
	{ conditions: Array<Condition>; taskNames: Array<string> | undefined; trials: number }
>;

/** An alias such as `sonnet` moves to a new model over time. A full ID ends in a version. */
const PINNED_MODEL_PATTERN = /^claude-.*\d/;

interface Batch {
	apiKey: string;
	isReference: boolean;
	model: string;
	packages: PackedPackages;
	publishedBefore: string;
	resultsDirectory: string;
	workDirectory: string;
}

interface Run {
	condition: Condition;
	task: string;
	trial: number;
}

await main();

async function main(): Promise<void> {
	const { positionals, values } = parseArgs({
		allowPositionals: true,
		options: {
			concurrency: { default: '3', type: 'string' },
			model: { type: 'string' },
			task: { multiple: true, type: 'string' },
		},
	});
	const command = positionals[0];
	if (!isCommand(command)) {
		throw new Error(`Pass a command: ${Object.keys(COMMANDS).join(', ')}.`);
	}
	const { conditions, taskNames, trials } = COMMANDS[command];
	const selectedTasks = values.task ?? taskNames ?? tasks.map((task) => task.name);
	for (const name of selectedTasks) taskNamed(name);

	const isReference = command === 'validate';
	const { apiKey, model } = isReference ? referenceAgent() : liveAgent(values.model);

	const startedAt = new Date().toISOString();
	const resultsDirectory = path.join(
		evalsRoot,
		'results',
		`${startedAt.replaceAll(':', '-')}-${command}`,
	);
	const workDirectory = await mkdtemp(path.join(tmpdir(), 'luke-ui-evals-'));
	const packages = await packPackages(path.join(resultsDirectory, 'packages'));
	const batch: Batch = {
		apiKey,
		isReference,
		model,
		packages,
		publishedBefore: startedAt,
		resultsDirectory,
		workDirectory,
	};
	await writeFile(
		path.join(resultsDirectory, 'run.json'),
		JSON.stringify(
			{
				agent: isReference ? 'reference solutions' : { cli: CLAUDE_CODE, effort: EFFORT, model },
				command,
				hasUncommittedChanges: git('status', '--porcelain') !== '',
				packages: packages.hashes,
				revision: git('rev-parse', 'HEAD'),
				startedAt,
				tasks: selectedTasks.map((name) => taskNamed(name)),
			},
			null,
			2,
		),
	);

	// Conditions alternate, so a change in the service during a batch reaches both.
	const runs = Array.from({ length: trials }, (_, index) => {
		return selectedTasks.flatMap((task) => {
			return conditions
				.filter((condition) => {
					return condition !== 'known-bypass' || taskNamed(task).detectedBy[condition];
				})
				.map((condition): Run => ({ condition, task, trial: index + 1 }));
		});
	}).flat();
	const records = await runAll(runs, Number(values.concurrency), batch);
	await rm(workDirectory, { force: true, recursive: true });
	console.log(
		`\n${formatReport(records)}\n\nSaved to ${path.relative(process.cwd(), resultsDirectory)}`,
	);

	const problems = isReference
		? records.flatMap(gradingProblems)
		: records.flatMap((record) => {
				return record.error === undefined ? [] : [`${describeRun(record)}: ${record.error}`];
			});
	if (problems.length > 0) {
		console.error(`\nProblems:\n${problems.map((problem) => `- ${problem}`).join('\n')}`);
		process.exitCode = 1;
	}
}

function isCommand(name: string | undefined): name is keyof typeof COMMANDS {
	return name !== undefined && Object.hasOwn(COMMANDS, name);
}

function taskNamed(name: string) {
	const task = tasks.find((candidate) => candidate.name === name);
	if (!task) throw new Error(`Unknown task "${name}".`);
	return task;
}

/** The reference CLI calls no model, so it must not receive a real credential. */
function referenceAgent(): Pick<Batch, 'apiKey' | 'model'> {
	delete process.env.CLAUDE_CODE_OAUTH_TOKEN;
	return { apiKey: 'reference-solutions-use-no-key', model: 'reference' };
}

function liveAgent(model: string | undefined): Pick<Batch, 'apiKey' | 'model'> {
	if (model === undefined || !PINNED_MODEL_PATTERN.test(model)) {
		throw new Error('Pass --model with a full Claude model ID, not an alias.');
	}
	const variable = getAgent('claude-code').getApiKeyEnvVar();
	const apiKey = process.env[variable];
	if (!apiKey) throw new Error('Set CLAUDE_CODE_OAUTH_TOKEN or ANTHROPIC_API_KEY.');
	return { apiKey, model };
}

async function runAll(
	runs: Array<Run>,
	concurrency: number,
	batch: Batch,
): Promise<Array<RunRecord>> {
	const records: Array<RunRecord> = [];
	const queue = [...runs.entries()];
	async function work(): Promise<void> {
		for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
			const [index, run] = next;
			console.log(`Started ${describeRun(run)}`);
			// oxlint-disable-next-line eslint/no-await-in-loop -- Each worker runs one eval at a time.
			const record = await runOne(run, batch);
			records[index] = record;
			// Saved after every run, so stopping a batch keeps what it has already paid for.
			saveRecords(records.flat(), batch.resultsDirectory);
			const failed = record.checks.filter((check) => check.status !== 'passed').length;
			const outcome = record.error ?? `${record.checks.length - failed} passed, ${failed} did not`;
			console.log(`Finished ${describeRun(run)}: ${outcome}`);
		}
	}
	await Promise.all(Array.from({ length: Math.max(1, concurrency) }, work));
	return records;
}

function saveRecords(records: Array<RunRecord>, directory: string): void {
	writeFileSync(path.join(directory, 'records.json'), JSON.stringify(records, null, 2));
	writeFileSync(path.join(directory, 'report.md'), `${formatReport(records)}\n`);
}

/** Runs one trial. It never rejects, so one infrastructure failure cannot end the batch. */
async function runOne(run: Run, batch: Batch): Promise<RunRecord> {
	const startedAt = Date.now();
	try {
		return await runTrial(run, batch);
	} catch (error) {
		return {
			...run,
			checks: [],
			costUsd: undefined,
			durationSeconds: (Date.now() - startedAt) / 1000,
			error: error instanceof Error ? error.message : String(error),
			guidance: undefined,
			protectedChanges: [],
		};
	}
}

async function runTrial(run: Run, batch: Batch): Promise<RunRecord> {
	const { condition, task, trial } = run;
	const name = path.join(task, condition, `trial-${trial}`);
	const fixturesDirectory = path.join(batch.workDirectory, name);
	await assembleFixture({
		condition,
		destination: path.join(fixturesDirectory, task),
		packages: batch.packages,
		publishedBefore: batch.publishedBefore,
		task,
	});

	let record: RunRecord | undefined;
	await runExperiment({
		apiKey: batch.apiKey,
		config: {
			...resolveConfig({
				agent: 'claude-code',
				agentOptions: batch.isReference
					? { cliPackage: REFERENCE_CLI }
					: { cliPackage: CLAUDE_CODE, effort: EFFORT },
				copyFiles: 'changed',
				earlyExit: false,
				onRunComplete: ({ runData }) => {
					const screenshotsDirectory = path.join(batch.resultsDirectory, name, 'screenshots');
					const collected = collectRun(run, runData, screenshotsDirectory);
					record = collected.record;
					return collected.runData;
				},
				// The agent's version of any of these would change what the verifier installs or runs.
				protectedPaths: ['*.*', '.npmrc', 'vendor/**', ...providedFiles(task)],
				runs: 1,
				sandbox: 'docker',
				setup: installBrowser,
				timeout: TIMEOUT_SECONDS,
				verifier: 'separate',
			}),
			model: batch.model,
		},
		experimentName: name,
		fixtures: [loadFixture(fixturesDirectory, task)],
		resultsDir: batch.resultsDirectory,
	});
	if (!record) throw new Error(`${describeRun(run)} finished without a result.`);
	return record;
}

/**
 * Installs Chromium for the checks. The runner calls it in the agent's sandbox and again in the
 * verifier, so both conditions also give the agent a browser. The system libraries need root, which
 * the sandbox API does not offer.
 */
async function installBrowser(sandbox: Sandbox): Promise<void> {
	if (!(sandbox instanceof DockerSandboxManager)) throw new Error('The evals need Docker.');
	// Dependencies are not installed yet, and the browser has to match the fixture's version.
	const manifest = JSON.parse(await sandbox.readFile('package.json')) as {
		devDependencies: { playwright: string };
	};
	const npx = ['npx', '--yes', `playwright@${manifest.devDependencies.playwright}`];
	execFileSync(
		'docker',
		['exec', '--user', 'root', sandbox.sandboxId, ...npx, 'install-deps', 'chromium'],
		{ stdio: 'pipe' },
	);
	const { exitCode, stderr } = await sandbox.runCommand('npx', [
		...npx.slice(1),
		'install',
		'chromium',
	]);
	if (exitCode !== 0) throw new Error(`Installing Chromium failed:\n${stderr}`);
}

function collectRun(run: Run, runData: EvalRunData, screenshotsDirectory: string) {
	const { result, transcript } = runData;
	const { checks, output, screenshots } = readGradingOutput(runData.outputContent?.eval ?? '');
	for (const { image, name } of screenshots) {
		mkdirSync(screenshotsDirectory, { recursive: true });
		writeFileSync(path.join(screenshotsDirectory, `${name}.png`), image);
	}
	// Installing writes the lockfile and the reference CLI's file mode, not the agent.
	const protectedChanges = (result.tampering ?? []).filter((file) => {
		return file !== 'package-lock.json' && !file.startsWith('vendor/reference-cli/');
	});
	// The verifier graded the original of each file, so the other checks cannot show the change.
	if (checks.length > 0) checks.push(checkProvidedFiles(run.task, protectedChanges));
	const record: RunRecord = {
		...run,
		checks,
		costUsd: result.usage?.costUsd,
		durationSeconds: result.duration,
		error: result.error ?? (checks.length === 0 ? 'Grading did not finish.' : undefined),
		guidance: transcript === undefined ? undefined : readGuidanceUse(transcript),
		protectedChanges,
	};
	return {
		record,
		runData: { ...runData, outputContent: { ...runData.outputContent, eval: output } },
	};
}

function checkProvidedFiles(task: string, protectedChanges: Array<string>): CheckResult {
	const prohibited = new Set(['package.json', ...providedFiles(task)]);
	const changed = protectedChanges.filter((file) => prohibited.has(file));
	return changed.length === 0
		? { name: PROVIDED_FILES_CHECK, status: 'passed' }
		: { message: `Changed ${changed.join(', ')}`, name: PROVIDED_FILES_CHECK, status: 'failed' };
}

/** What is wrong with a task's checks, judged by the solutions whose outcome is known. */
function gradingProblems(record: RunRecord): Array<string> {
	const run = describeRun(record);
	if (record.error !== undefined) return [`${run}: ${record.error}`];
	const { detectedBy } = taskNamed(record.task);
	const { condition } = record;
	const expected = new Set(
		condition === 'known-bad' || condition === 'known-bypass' ? detectedBy[condition] : [],
	);
	const failed = new Set(
		record.checks.filter((check) => check.status !== 'passed').map((check) => check.name),
	);
	return [
		...[...failed].filter((name) => !expected.has(name)).map((name) => `${run} failed "${name}"`),
		...[...expected].filter((name) => !failed.has(name)).map((name) => `${run} passed "${name}"`),
	];
}

function describeRun({ condition, task, trial }: Run): string {
	return `${task} ${condition} ${trial}`;
}

function git(...args: Array<string>): string {
	return execFileSync('git', args, { cwd: evalsRoot, encoding: 'utf8' }).trim();
}
