/**
 * Builds the self-contained fixture directories the runner uploads. Each holds the consumer app, one
 * task's files, the packed packages, and the bundled grading, so a sandbox needs nothing from this
 * repository.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

export const evalsRoot = fileURLToPath(new URL('..', import.meta.url));

/**
 * What the agent works with. `control` and `treatment` hold the same packages, including the skill
 * inside `@luke-ui/react`. Only `treatment` also registers that skill where Claude Code finds it.
 * The others replace the agent with a solution from the task's directory.
 */
export type Condition = 'control' | 'known-bad' | 'known-bypass' | 'known-good' | 'treatment';

export interface PackedPackages {
	directory: string;
	/** SHA-256 of each tarball, keyed by file name. */
	hashes: Record<string, string>;
}

const PACKAGES = {
	'luke-ui-react.tgz': 'react',
	'luke-ui-theme-tactile.tgz': 'theme-tactile',
};

/** Where the fixture holds the reference CLI, relative to its root. */
export const REFERENCE_CLI = './vendor/reference-cli';

/** Packs the workspace builds as `pnpm publish` would, resolving `catalog:` and `workspace:`. */
export async function packPackages(directory: string): Promise<PackedPackages> {
	await mkdir(directory, { recursive: true });
	const entries = await Promise.all(
		Object.entries(PACKAGES).map(async ([file, workspace]) => {
			const tarball = path.join(directory, file);
			execFileSync('pnpm', ['pack', '--out', tarball], {
				cwd: path.join(evalsRoot, '..', 'packages', '@luke-ui', workspace),
				stdio: ['ignore', 'ignore', 'inherit'],
			});
			const hash = createHash('sha256').update(await readFile(tarball));
			return [file, hash.digest('hex')] as const;
		}),
	);
	return { directory, hashes: Object.fromEntries(entries) };
}

/** The application code a task provides, which its prompt tells the agent not to change. */
export function providedFiles(task: string): Array<string> {
	const directory = path.join(evalsRoot, 'tasks', task, 'files');
	return readdirSync(directory, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => path.relative(directory, path.join(entry.parentPath, entry.name)));
}

export async function assembleFixture(options: {
	condition: Condition;
	destination: string;
	packages: PackedPackages;
	/** Newest publish date npm may install, so every run in a batch resolves the same versions. */
	publishedBefore: string;
	task: string;
}): Promise<void> {
	const { condition, destination, packages, publishedBefore, task } = options;
	const taskDirectory = path.join(evalsRoot, 'tasks', task);
	const vendor = path.join(destination, 'vendor');

	await cp(path.join(evalsRoot, 'fixture'), destination, { recursive: true });
	await cp(path.join(taskDirectory, 'files'), destination, { recursive: true });
	await cp(path.join(taskDirectory, 'PROMPT.md'), path.join(destination, 'PROMPT.md'));
	await cp(packages.directory, vendor, { recursive: true });
	await writeFile(path.join(destination, '.npmrc'), `before=${publishedBefore}\n`);
	await build({
		bundle: true,
		entryPoints: [path.join(taskDirectory, 'grade.ts')],
		format: 'esm',
		outfile: path.join(destination, 'EVAL.ts'),
		packages: 'external',
		platform: 'node',
	});

	if (condition === 'control') return;
	if (condition === 'treatment') {
		await registerSkill(destination, vendor);
		return;
	}
	const cli = path.join(destination, REFERENCE_CLI);
	await cp(path.join(taskDirectory, condition), path.join(cli, 'solution'), { recursive: true });
	await cp(path.join(evalsRoot, 'reference-cli.mjs'), path.join(cli, 'cli.mjs'));
	await writeFile(
		path.join(cli, 'package.json'),
		JSON.stringify({ bin: { claude: 'cli.mjs' }, name: 'reference-cli', version: '0.0.0' }),
	);
}

/** Copies the skill out of the packed package, so both conditions hold the same text. */
async function registerSkill(destination: string, vendor: string): Promise<void> {
	const claude = path.join(destination, '.claude');
	await mkdir(claude, { recursive: true });
	execFileSync('tar', [
		'-xzf',
		path.join(vendor, 'luke-ui-react.tgz'),
		'-C',
		claude,
		'--strip-components=1',
		'package/skills',
	]);
}
