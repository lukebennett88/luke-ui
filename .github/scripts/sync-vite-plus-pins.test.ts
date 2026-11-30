import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { expect, test } from 'vite-plus/test';
import type { VitePlusManifest } from './sync-vite-plus-pins.js';
import {
	catalogEntry,
	setCatalogEntries,
	syncVitePlusPins,
	vitePlusPins,
} from './sync-vite-plus-pins.js';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const require = createRequire(import.meta.url);

const manifest: VitePlusManifest = {
	version: '1.8.0',
	dependencies: { vite: 'npm:@voidzero-dev/vite-plus-core@8.3.8001', vitest: '5.1.1' },
	peerDependencies: { '@vitest/browser-playwright': '5.1.1' },
};

test('the catalog matches the pins of the installed vite-plus', async () => {
	const workspace = await readFile(`${repoRoot}/pnpm-workspace.yaml`, 'utf8');
	const installed = require('vite-plus/package.json') as VitePlusManifest;
	expect(installed.version).toBe(catalogEntry(workspace, 'vite-plus'));

	// Renovate updates only vite-plus. Run `pnpm sync:vite-plus` to copy its pins into the catalog.
	const catalog = new Map<string, string | undefined>();
	for (const name of vitePlusPins(installed).keys())
		catalog.set(name, catalogEntry(workspace, name));
	expect(catalog).toEqual(vitePlusPins(installed));
});

test('derives the coupled catalog entries from a vite-plus manifest', () => {
	expect(vitePlusPins(manifest)).toEqual(
		new Map([
			['vite', 'npm:@voidzero-dev/vite-plus-core@8.3.8001'],
			['vitest', '5.1.1'],
			['@vitest/browser-playwright', '5.1.1'],
			['@vitest/coverage-v8', '5.1.1'],
			['@vitest/ui', '5.1.1'],
		]),
	);
});

for (const [field, invalid] of [
	['vitest', { ...manifest, dependencies: { ...manifest.dependencies, vitest: '^5.1.1' } }],
	['vite', { ...manifest, dependencies: { ...manifest.dependencies, vite: '8.3.8001' } }],
	['@vitest/browser-playwright', { ...manifest, peerDependencies: {} }],
] as const) {
	test(`rejects a manifest that does not pin ${field} exactly`, () => {
		expect(() => vitePlusPins(invalid)).toThrow(field);
	});
}

test('rewrites quoted and unquoted catalog entries and nothing else', () => {
	const workspace = [
		'overrides:',
		"  vitest@*: 'catalog:'",
		'catalog:',
		"  '@vitest/ui': 5.1.0",
		'  vite-plus: 1.8.0',
		'  vitest: 5.1.0',
		'minimumReleaseAgeExclude:',
		'  - vitest',
		'',
	].join('\n');
	const pins = new Map([
		['@vitest/ui', '5.1.1'],
		['vitest', '5.1.1'],
	]);
	expect(setCatalogEntries(workspace, pins)).toBe(
		workspace
			.replace("'@vitest/ui': 5.1.0", "'@vitest/ui': 5.1.1")
			.replace('vitest: 5.1.0', 'vitest: 5.1.1'),
	);
	expect(() => setCatalogEntries(workspace, new Map([['vite', '8']]))).toThrow('vite');
});

test('regenerates the lockfile on the run after a failed regeneration', async () => {
	const root = await mkdtemp(path.join(tmpdir(), 'sync-vite-plus-'));
	const workspacePath = path.join(root, 'pnpm-workspace.yaml');
	await writeFile(
		workspacePath,
		[
			'catalog:',
			"  '@vitest/browser-playwright': 5.1.0",
			"  '@vitest/coverage-v8': 5.1.0",
			"  '@vitest/ui': 5.1.0",
			'  vite: npm:@voidzero-dev/vite-plus-core@8.3.8000',
			'  vite-plus: 1.8.0',
			'  vitest: 5.1.0',
			'',
		].join('\n'),
	);
	const options = { workspacePath, fetchManifest: async () => manifest, log: () => {} };

	const failure = new Error('pnpm install failed');
	await expect(
		syncVitePlusPins({
			...options,
			regenerateLockfile: () => {
				throw failure;
			},
		}),
	).rejects.toBe(failure);

	let regenerations = 0;
	await syncVitePlusPins({ ...options, regenerateLockfile: () => (regenerations += 1) });
	expect(regenerations).toBe(1);
	expect(catalogEntry(await readFile(workspacePath, 'utf8'), 'vitest')).toBe('5.1.1');
});
