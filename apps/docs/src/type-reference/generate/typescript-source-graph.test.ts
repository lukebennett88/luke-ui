import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vite-plus/test';
import {
	collectTypescriptSourceGraph,
	hashModuleAndDependencies,
	hashTypescriptSourceGraph,
} from './typescript-source-graph.js';

test('resolves an extensionless directory import to its index file', () => {
	const root = mkdtempSync(join(tmpdir(), 'luke-source-graph-dir-'));
	try {
		mkdirSync(join(root, 'dep'), { recursive: true });
		writeFileSync(join(root, 'dep', 'index.ts'), 'export type Dep = string;\n');
		const entryPath = join(root, 'entry.ts');
		const entryContent = "import type { Dep } from './dep';\nexport type Entry = Dep;\n";
		writeFileSync(entryPath, entryContent);

		const graph = collectTypescriptSourceGraph(entryPath, entryContent);
		expect(graph.files).toContain(join(root, 'dep', 'index.ts'));
		expect(graph.files).not.toContain(join(root, 'dep'));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test('source graph hash changes when a directory-imported module changes', () => {
	const root = mkdtempSync(join(tmpdir(), 'luke-source-graph-hash-'));
	try {
		mkdirSync(join(root, 'dep'), { recursive: true });
		const depPath = join(root, 'dep', 'index.ts');
		writeFileSync(depPath, 'export type Dep = string;\n');
		const entryPath = join(root, 'entry.ts');
		const entryContent = "import type { Dep } from './dep';\nexport type Entry = Dep;\n";
		writeFileSync(entryPath, entryContent);

		const before = hashTypescriptSourceGraph(entryPath, entryContent);
		writeFileSync(depPath, 'export type Dep = number;\n');
		expect(hashTypescriptSourceGraph(entryPath, entryContent)).not.toBe(before);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test('module and dependencies hash changes with an imported module or the lockfile', () => {
	const root = mkdtempSync(join(tmpdir(), 'luke-module-deps-hash-'));
	try {
		const depPath = join(root, 'dep.ts');
		const modulePath = join(root, 'module.ts');
		const lockfilePath = join(root, 'pnpm-lock.yaml');
		writeFileSync(depPath, 'export const dep = 1;\n');
		writeFileSync(modulePath, "import { dep } from './dep';\nexport const value = dep;\n");
		writeFileSync(lockfilePath, 'lockfileVersion: 9.0\n');

		const initial = hashModuleAndDependencies(modulePath, lockfilePath);
		writeFileSync(depPath, 'export const dep = 2;\n');
		const afterCodeChange = hashModuleAndDependencies(modulePath, lockfilePath);
		writeFileSync(lockfilePath, 'lockfileVersion: 9.0\npackages: {}\n');
		const afterLockfileChange = hashModuleAndDependencies(modulePath, lockfilePath);

		expect(new Set([initial, afterCodeChange, afterLockfileChange]).size).toBe(3);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
