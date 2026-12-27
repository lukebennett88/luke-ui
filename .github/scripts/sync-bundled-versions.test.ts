import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, onTestFinished, test } from 'vite-plus/test';

const script = fileURLToPath(new URL('./sync-bundled-versions.ts', import.meta.url));

// The lockfile resolves `bundled` to 1.2.0, above the `^1.0.0` the manifest declares.
const lockfile = `lockfileVersion: '9.0'

importers:
  .: {}
  packages/theme:
    devDependencies:
      bundled:
        specifier: ^1.0.0
        version: 1.2.0

packages:
  bundled@1.2.0:
    resolution: {integrity: sha512-AAAA}

snapshots:
  bundled@1.2.0: {}
`;

function manifestWith(inlinedDependencies: Record<string, unknown>) {
	const manifest = {
		name: 'theme',
		version: '0.0.0',
		files: ['dist'],
		devDependencies: { bundled: '^1.0.0' },
		inlinedDependencies,
	};
	return `${JSON.stringify(manifest, null, '\t')}\n`;
}

function createWorkspace(manifest: string) {
	const root = mkdtempSync(path.join(tmpdir(), 'sync-bundled-versions-'));
	onTestFinished(() => rmSync(root, { force: true, recursive: true }));
	const manifestPath = path.join(root, 'packages/theme/package.json');
	// The script finds the workspace root from its own location.
	const scriptPath = path.join(root, '.github/scripts/sync-bundled-versions.ts');
	mkdirSync(path.dirname(manifestPath), { recursive: true });
	cpSync(script, scriptPath);
	writeFileSync(path.join(root, 'package.json'), '{ "name": "root", "private": true }\n');
	writeFileSync(path.join(root, 'pnpm-workspace.yaml'), "packages: ['packages/*']\n");
	writeFileSync(path.join(root, 'pnpm-lock.yaml'), lockfile);
	writeFileSync(manifestPath, manifest);
	return {
		readManifest: () => readFileSync(manifestPath, 'utf8'),
		sync: () => execFileSync('node', [scriptPath], { encoding: 'utf8', stdio: 'pipe' }),
	};
}

test('copies the lockfile version and changes nothing else', () => {
	const workspace = createWorkspace(manifestWith({ bundled: '1.0.0' }));

	expect(workspace.sync()).toBe('theme: bundled 1.0.0 -> 1.2.0\n');
	expect(workspace.readManifest()).toBe(manifestWith({ bundled: '1.2.0' }));

	expect(workspace.sync()).toBe('');
	expect(workspace.readManifest()).toBe(manifestWith({ bundled: '1.2.0' }));
});

const unsupported = {
	'a package bundled in several versions': { bundled: ['1.0.0', '1.2.0'] },
	'a package bundled only through another dependency': { bundled: '1.0.0', indirect: '1.0.0' },
};

for (const [description, inlinedDependencies] of Object.entries(unsupported)) {
	test(`stops without writing for ${description}`, () => {
		const manifest = manifestWith(inlinedDependencies);
		const workspace = createWorkspace(manifest);

		expect(() => workspace.sync()).toThrow('Build theme to update its bundled version of');
		expect(workspace.readManifest()).toBe(manifest);
	});
}
