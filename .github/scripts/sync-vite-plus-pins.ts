// Sets the catalog's `vite`, `vitest`, and `@vitest/*` entries to the versions that the catalog's
// `vite-plus` release pins, then regenerates the lockfile. Renovate updates only `vite-plus`, and
// the `Sync vite-plus pins` workflow runs this on Renovate's branch. Run it by hand with
// `pnpm sync:vite-plus` after changing the `vite-plus` catalog entry.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface VitePlusManifest {
	version: string;
	dependencies?: Record<string, string>;
	peerDependencies?: Record<string, string>;
}

const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const VITE_PLUS_CORE = 'npm:@voidzero-dev/vite-plus-core@';

/** Maps each catalog entry that has to match vite-plus to the value vite-plus pins. */
export function vitePlusPins(manifest: VitePlusManifest) {
	const vite = manifest.dependencies?.vite ?? '';
	if (!vite.startsWith(VITE_PLUS_CORE) || !isExact(vite.slice(VITE_PLUS_CORE.length))) {
		throw new Error(
			`vite-plus@${manifest.version} pins vite as "${vite}", not ${VITE_PLUS_CORE}<x.y.z>`,
		);
	}
	const vitest = exactVersion(manifest, manifest.dependencies?.vitest, 'vitest');
	const browserPlaywright = exactVersion(
		manifest,
		manifest.peerDependencies?.['@vitest/browser-playwright'],
		'@vitest/browser-playwright',
	);
	return new Map([
		['vite', vite],
		['vitest', vitest],
		['@vitest/browser-playwright', browserPlaywright],
		// vite-plus does not declare these. Vitest publishes every package at the same version.
		['@vitest/coverage-v8', vitest],
		['@vitest/ui', vitest],
	]);
}

/** Reads an entry from the `catalog:` block of pnpm-workspace.yaml. */
export function catalogEntry(workspace: string, name: string) {
	for (const entry of catalogEntries(workspace.split('\n'))) {
		if (entry.name === name) return entry.value;
	}
	return undefined;
}

/** Rewrites `catalog:` entries in pnpm-workspace.yaml, leaving every other line as it was. */
export function setCatalogEntries(workspace: string, values: Map<string, string>) {
	const lines = workspace.split('\n');
	const missing = new Set(values.keys());
	for (const entry of catalogEntries(lines)) {
		const value = values.get(entry.name);
		if (value === undefined) continue;
		lines[entry.line] = `${entry.key}: ${value}`;
		missing.delete(entry.name);
	}
	if (missing.size > 0) {
		throw new Error(`pnpm-workspace.yaml has no catalog entry for ${[...missing].join(', ')}`);
	}
	return lines.join('\n');
}

function* catalogEntries(lines: Array<string>) {
	const start = lines.indexOf('catalog:');
	if (start === -1) return;
	for (let line = start + 1; line < lines.length; line += 1) {
		const match = /^( {2}('?)([^':]+)\2): (.+)$/.exec(lines[line] ?? '');
		if (!match) return;
		const [, key = '', , name = '', value = ''] = match;
		yield { key, line, name, value };
	}
}

function exactVersion(manifest: VitePlusManifest, version: string | undefined, name: string) {
	if (!version || !isExact(version)) {
		throw new Error(`vite-plus@${manifest.version} does not pin ${name} at an exact version`);
	}
	return version;
}

function isExact(version: string) {
	return EXACT_VERSION.test(version);
}

export interface SyncOptions {
	/** Path to the pnpm-workspace.yaml whose catalog to update. */
	workspacePath: string;
	fetchManifest: (version: string) => Promise<VitePlusManifest>;
	regenerateLockfile: () => void;
	log: (message: string) => void;
}

/** Sets the catalog to the pins of its vite-plus release, then regenerates the lockfile. */
export async function syncVitePlusPins(options: SyncOptions) {
	const { workspacePath, fetchManifest, regenerateLockfile, log } = options;
	const workspace = readFileSync(workspacePath, 'utf8');
	const version = catalogEntry(workspace, 'vite-plus') ?? '';
	if (!isExact(version)) throw new Error(`Pin vite-plus at an exact version, not "${version}"`);

	const pins = vitePlusPins(await fetchManifest(version));
	const updated = setCatalogEntries(workspace, pins);
	if (updated === workspace) {
		log(`The catalog already matches vite-plus@${version}`);
	} else {
		writeFileSync(workspacePath, updated);
		for (const [name, value] of pins) {
			const previous = catalogEntry(workspace, name);
			if (previous !== value) log(`${name}: ${previous} -> ${value}`);
		}
	}
	// Regenerate even when the catalog already matches. A run whose regeneration failed has written
	// the catalog, so the next run sees no catalog change but still has a stale lockfile.
	regenerateLockfile();
}

async function main() {
	const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
	await syncVitePlusPins({
		workspacePath: path.join(root, 'pnpm-workspace.yaml'),
		async fetchManifest(version) {
			const response = await fetch(`https://registry.npmjs.org/vite-plus/${version}`);
			if (!response.ok) throw new Error(`npm returned ${response.status} for vite-plus@${version}`);
			return (await response.json()) as VitePlusManifest;
		},
		regenerateLockfile() {
			execFileSync('pnpm', ['install', '--lockfile-only', '--ignore-scripts', '--no-runtime'], {
				cwd: root,
				stdio: 'inherit',
			});
		},
		log(message) {
			process.stdout.write(`${message}\n`);
		},
	});
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
