// Sets each package's `inlinedDependencies` to the versions in the lockfile. The packer writes the
// same versions during a build, but Renovate cannot build, so the `Sync Renovate branches` workflow
// runs this on its branches. It reads the lockfile only, so it needs no installed dependencies.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

interface Project {
	path: string;
	dependencies?: Record<string, { version: string }>;
	devDependencies?: Record<string, { version: string }>;
}

interface Manifest {
	name: string;
	inlinedDependencies?: Record<string, unknown>;
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const projects = JSON.parse(
	execFileSync('pnpm', ['list', '--recursive', '--lockfile-only', '--depth', '0', '--json'], {
		cwd: root,
		encoding: 'utf8',
	}),
) as Array<Project>;

for (const project of projects) {
	const manifestPath = path.join(project.path, 'package.json');
	const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest;
	const bundled = manifest.inlinedDependencies;
	if (!bundled) continue;

	let hasChanged = false;
	for (const [name, previous] of Object.entries(bundled)) {
		const version = (project.devDependencies?.[name] ?? project.dependencies?.[name])?.version;
		// The packer lists several versions as an array. A package that is bundled only through another
		// dependency has no version of its own here. Both need a build.
		if (typeof previous !== 'string' || version === undefined) {
			throw new Error(`Build ${manifest.name} to update its bundled version of ${name}`);
		}
		if (version === previous) continue;
		bundled[name] = version;
		hasChanged = true;
		process.stdout.write(`${manifest.name}: ${name} ${previous} -> ${version}\n`);
	}
	if (hasChanged) writeFileSync(manifestPath, `${JSON.stringify(manifest, null, '\t')}\n`);
}
