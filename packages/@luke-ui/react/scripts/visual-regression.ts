import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { mkdir, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import {
	VISUAL_BASELINE_DIR,
	VISUAL_CAPTURE_DIR_ENV,
	VISUAL_CURRENT_DIR,
	VISUAL_DIFF_DIR,
	VISUAL_SUMMARY_FILE,
	visualPackageRoot,
	visualRepoRootFromPackage,
} from './visual-regression-contract.js';
import { assertCapturesPainted, compareCaptures, countResults } from './visual-regression-lib.js';

const BASELINE_MISSING = [
	'No visual baseline found.',
	'Run "Visual baseline" on `main`, or capture one locally:',
	'',
	'  pnpm run test:visual:capture',
	'',
	'Host Chromium (may differ from CI):',
	'',
	`  VISUAL_CAPTURE_DIR=${VISUAL_BASELINE_DIR} pnpm --filter @luke-ui/react run test:visual:capture`,
].join('\n');

const packageRoot = visualPackageRoot(import.meta.url);
const repoRoot = visualRepoRootFromPackage(packageRoot);

const baselineDir = resolveDir(process.env.VISUAL_BASELINE_DIR, VISUAL_BASELINE_DIR);
const currentDir = resolveDir(process.env.VISUAL_CAPTURE_DIR, VISUAL_CURRENT_DIR);
const diffDir = path.join(repoRoot, ...VISUAL_DIFF_DIR.split('/'));
const summaryFile = path.join(repoRoot, ...VISUAL_SUMMARY_FILE.split('/'));

await assertSeparateDirectories(baselineDir, currentDir);
if (!(await hasPngs(baselineDir))) throw new Error(BASELINE_MISSING);

await captureCurrent();
await assertCapturesPainted(currentDir);

await rm(diffDir, { force: true, recursive: true });
const results = await compareCaptures(baselineDir, currentDir, diffDir);
const counts = countResults(results);
await mkdir(path.dirname(summaryFile), { recursive: true });
await writeFile(summaryFile, `${JSON.stringify({ counts, results }, null, 2)}\n`);

const review = counts.changed + counts.added + counts.removed;
log(
	`${counts.changed} changed, ${counts.added} added, ${counts.removed} removed, ${counts.unchanged} unchanged`,
);
log(review > 0 ? `Expected/actual/diff PNGs: ${diffDir}` : 'No visual changes.');

// CI reports differences in its job summary without failing. Local differences fail.
if (review > 0 && process.env.VISUAL_REPORT_ONLY !== '1') process.exitCode = 2;

async function captureCurrent() {
	await rm(currentDir, { force: true, recursive: true });
	await mkdir(currentDir, { recursive: true });
	execFileSync(
		'pnpm',
		['exec', 'vp', 'test', 'run', '--project=browser', "--tagsFilter='visual'", '--update'],
		{
			cwd: packageRoot,
			env: { ...process.env, [VISUAL_CAPTURE_DIR_ENV]: currentDir },
			stdio: 'inherit',
		},
	);
}

function resolveDir(configured: string | undefined, fallback: string) {
	const trimmed = configured?.trim();
	return trimmed ? path.resolve(trimmed) : path.join(repoRoot, ...fallback.split('/'));
}

async function assertSeparateDirectories(baseline: string, current: string) {
	const [realBaseline, realCurrent] = await Promise.all([
		resolveDirectoryPath(baseline),
		resolveDirectoryPath(current),
	]);
	if (
		containsPath(baseline, current) ||
		containsPath(current, baseline) ||
		containsPath(realBaseline, realCurrent) ||
		containsPath(realCurrent, realBaseline)
	) {
		throw new Error('VISUAL_BASELINE_DIR and VISUAL_CAPTURE_DIR must not overlap.');
	}
}

function containsPath(parent: string, child: string): boolean {
	const relative = path.relative(parent, child);
	return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

async function resolveDirectoryPath(directory: string): Promise<string> {
	try {
		return await realpath(directory);
	} catch (error) {
		const parent = path.dirname(directory);
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT' || parent === directory) throw error;
		// The capture directory may not exist yet. Resolve any symlinks in its ancestors.
		return path.join(await resolveDirectoryPath(parent), path.basename(directory));
	}
}

async function hasPngs(directory: string): Promise<boolean> {
	const entries = await readdir(directory, { recursive: true, withFileTypes: true }).catch(
		() => [],
	);
	return entries.some((entry) => entry.isFile() && entry.name.endsWith('.png'));
}

function log(message: string) {
	console.log(message);
}
