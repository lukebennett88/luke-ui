/**
 * Global setup for the packed-consumer scenarios, which run with `pnpm run test:consumer` because
 * their npm installs need network access.
 *
 * It packs the workspace builds of React, Paper, and Tactile. When `LUKE_UI_REACT_SPEC` names a
 * version or dist-tag, it uses that published React instead, with the published Tactile that
 * `LUKE_UI_TACTILE_SPEC` names, or `latest`. It then installs one consumer outside the repository
 * with the newest peers the published ranges allow, and one with the lowest, and builds both. Every
 * scenario reads the result through `inject('packedConsumer')`.
 */

import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { TestProject } from 'vite-plus/test/node';
import {
	MINIMUM_TYPESCRIPT,
	measureBundle,
	npm,
	readManifest,
	run,
	scopeRoot,
} from './environment.js';
import type { Consumer, ConsumerFixture, PackedPackage } from './environment.js';
import { DEFINE_THEME_ENTRY, reactFixture } from './react-fixture.js';
import { themeFixture } from './theme-fixture.js';

const registrySpec = process.env.LUKE_UI_REACT_SPEC?.trim() || undefined;
const tactileSpec = process.env.LUKE_UI_TACTILE_SPEC?.trim() || 'latest';

const THEME_PACKAGES = ['@luke-ui/theme-paper', '@luke-ui/theme-tactile'];

const workspaceRequire = createRequire(import.meta.url);
/**
 * The consumer builds with the Vite the workspace installs, pinned exactly. Bundler drift is not part
 * of the package contract.
 */
const workspaceVite = readManifest(workspaceRequire.resolve('vite/package.json'));
const VITE_SPEC =
	workspaceVite.name === 'vite'
		? workspaceVite.version
		: `npm:${workspaceVite.name}@${workspaceVite.version}`;

/**
 * Theme modules that runtime code shares with theme generation. Every other theme module a
 * `defineTheme` import bundles counts as theme generation.
 */
const RUNTIME_THEME_MODULES = new Set([
	'@luke-ui/react/src/theme/literal-scale.ts',
	'@luke-ui/react/src/theme/rem.ts',
	'@luke-ui/react/src/theme/theme-class-name.ts',
	'@luke-ui/react/src/theme/type-styles.ts',
]);
const THEME_MODULE_PATTERN = /^@luke-ui\/react\/src\/theme\//;

interface PeerSet {
	isLowest: boolean;
	label: string;
	/** Picks the version installed for a range. */
	resolve: (name: string, range: string) => string;
	slug: string;
	/** TypeScript range the set type-checks with. */
	typescriptRange: string;
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
	const workDir = await mkdtemp(path.join(tmpdir(), 'luke-ui-consumer-'));

	const react =
		registrySpec === undefined
			? await packWorkspacePackage(workDir, '@luke-ui/react')
			: await fetchFromRegistry(workDir, registrySpec);
	let themes: Array<PackedPackage> = [];
	if (registrySpec === undefined) {
		themes = await Promise.all(THEME_PACKAGES.map((name) => packWorkspacePackage(workDir, name)));
	} else {
		process.stdout.write(
			'Skipping the theme package checks, which test the workspace builds. ' +
				'LUKE_UI_REACT_SPEC tests a published @luke-ui/react.\n',
		);
	}
	const fixtures = [reactFixture(react)];
	if (themes.length > 0) fixtures.push(themeFixture(themes));

	const peerSets: Array<PeerSet> = [
		{
			isLowest: false,
			label: 'the newest peers',
			resolve: (name, range) => {
				if (name === 'react' || name === 'react-dom') {
					return publishedVersion(workDir, name, range, 'newest');
				}
				return range;
			},
			slug: 'newest',
			typescriptRange: readManifest(workspaceRequire.resolve('typescript/package.json')).version,
		},
		{
			isLowest: true,
			label: `the lowest peers and TypeScript ${MINIMUM_TYPESCRIPT}`,
			resolve: (name, range) => publishedVersion(workDir, name, range, 'lowest'),
			slug: 'lowest',
			typescriptRange: `~${MINIMUM_TYPESCRIPT}.0`,
		},
	];
	// Each consumer installs and builds with synchronous commands, so they still run one at a time.
	const consumers = await Promise.all(
		peerSets.map((peerSet) =>
			createConsumer(path.join(workDir, peerSet.slug), peerSet, react, fixtures),
		),
	);

	project.provide('packedConsumer', { consumers, react, themes });
	return () => rm(workDir, { force: true, recursive: true });
}

/** Installs a consumer application, prepares its fixtures, and builds it. */
async function createConsumer(
	dir: string,
	peerSet: PeerSet,
	react: PackedPackage,
	fixtures: Array<ConsumerFixture>,
): Promise<Consumer> {
	const peers = Object.fromEntries(
		Object.entries(react.manifest.peerDependencies).map(([name, range]) => [
			name,
			peerSet.resolve(name, range),
		]),
	);
	const typescript = peerSet.resolve('typescript', peerSet.typescriptRange);
	const reactVersion = peers.react;
	if (reactVersion === undefined) throw new Error('Expected a react peer.');
	const reactDomVersion = peers['react-dom'] ?? reactVersion;
	const typeChecked = fixtures.flatMap((fixture) => fixture.typeChecked);

	const files: Record<string, string> = {
		'package.json': JSON.stringify(
			{
				name: `luke-ui-consumer-${peerSet.slug}`,
				private: true,
				type: 'module',
				dependencies: {
					...Object.assign({}, ...fixtures.map((fixture) => fixture.dependencies)),
					...peers,
				},
				devDependencies: {
					...Object.assign({}, ...fixtures.map((fixture) => fixture.devDependencies)),
					'@types/react': typesRange(reactVersion, peerSet),
					'@types/react-dom': typesRange(reactDomVersion, peerSet),
					typescript,
					vite: VITE_SPEC,
				},
			},
			null,
			2,
		),
		'tsconfig.bundler.json': tsconfig('esnext', 'bundler', typeChecked),
		'tsconfig.nodenext.json': tsconfig('nodenext', 'nodenext', typeChecked),
		...Object.assign({}, ...fixtures.map((fixture) => fixture.files)),
	};
	await Promise.all(
		Object.entries(files).map(async ([name, source]) => {
			await mkdir(path.dirname(path.join(dir, name)), { recursive: true });
			await writeFile(path.join(dir, name), source);
		}),
	);
	npm(['install', '--no-audit', '--no-fund', '--ignore-scripts'], dir);

	for (const [command, ...args] of fixtures.flatMap((fixture) => fixture.prepare)) {
		run(command!, args, dir);
	}
	run('node', ['build-app.mjs'], dir);

	return {
		dir,
		isLowest: peerSet.isLowest,
		label: peerSet.label,
		peers,
		themeGenerationSources: measureBundle(dir, DEFINE_THEME_ENTRY).sources.filter(
			(source) => THEME_MODULE_PATTERN.test(source) && !RUNTIME_THEME_MODULES.has(source),
		),
		typescript,
	};
}

/**
 * DefinitelyTyped publishes its patch versions independently of the runtimes. The lowest peers take
 * the types of their own minor, so declarations that need newer React types fail the type check.
 */
function typesRange(runtimeVersion: string, { isLowest }: PeerSet): string {
	const [major, minor] = runtimeVersion.split('.');
	return isLowest ? `~${major}.${minor}.0` : major!;
}

function tsconfig(module: string, moduleResolution: string, files: Array<string>): string {
	return JSON.stringify(
		{
			compilerOptions: {
				allowImportingTsExtensions: true,
				jsx: 'react-jsx',
				lib: ['es2022', 'dom', 'dom.iterable'],
				module,
				moduleResolution,
				noEmit: true,
				skipLibCheck: false,
				strict: true,
				target: 'es2022',
				types: [],
			},
			files,
		},
		null,
		2,
	);
}

/** Packs a workspace package. The published packages do not depend on each other at runtime. */
async function packWorkspacePackage(workDir: string, name: string): Promise<PackedPackage> {
	const slug = name.slice('@luke-ui/'.length);
	const tarball = await pnpmPack(workDir, slug);
	const contents = await extract(workDir, tarball, slug);
	return {
		contents,
		files: listFiles(contents),
		installSpecs: { [name]: `file:${tarball}` },
		manifest: readManifest(path.join(contents, 'package.json')),
	};
}

async function fetchFromRegistry(workDir: string, spec: string): Promise<PackedPackage> {
	const destination = path.join(workDir, 'pack', 'registry');
	await mkdir(destination, { recursive: true });
	npm(['pack', `@luke-ui/react@${spec}`, '--pack-destination', destination], workDir);
	const contents = await extract(
		workDir,
		path.join(destination, onlyTarball(destination)),
		'react',
	);
	const manifest = readManifest(path.join(contents, 'package.json'));
	return {
		contents,
		files: listFiles(contents),
		installSpecs: {
			// The exact version, because a dist-tag can move between the pack and the install.
			'@luke-ui/react': manifest.version,
			// The React consumer imports Tactile's stylesheet, and a registry run packs no themes.
			'@luke-ui/theme-tactile': tactileSpec,
		},
		manifest,
	};
}

async function pnpmPack(workDir: string, slug: string): Promise<string> {
	const destination = path.join(workDir, 'pack', slug);
	await mkdir(destination, { recursive: true });
	run('pnpm', ['pack', '--pack-destination', destination], path.join(scopeRoot, slug), process.env);
	return path.join(destination, onlyTarball(destination));
}

function onlyTarball(directory: string): string {
	const tarballs = readdirSync(directory).filter((name) => name.endsWith('.tgz'));
	if (tarballs.length !== 1) {
		throw new Error(
			`Expected one tarball in ${directory}, found ${tarballs.join(', ') || 'none'}.`,
		);
	}
	return tarballs[0]!;
}

async function extract(workDir: string, tarball: string, slug: string): Promise<string> {
	const destination = path.join(workDir, 'extracted', slug);
	await mkdir(destination, { recursive: true });
	run('tar', ['-xzf', tarball, '-C', destination], workDir);
	return path.join(destination, 'package');
}

function listFiles(root: string, prefix = ''): Array<string> {
	return readdirSync(path.join(root, prefix), { withFileTypes: true }).flatMap((entry) => {
		const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
		return entry.isDirectory() ? listFiles(root, relative) : [relative];
	});
}

function publishedVersion(
	workDir: string,
	name: string,
	range: string,
	edge: 'lowest' | 'newest',
): string {
	const versions: unknown = JSON.parse(
		npm(['view', `${name}@${range}`, 'version', '--json'], workDir),
	);
	// npm lists versions by publish date, so a patch to an older minor can come last.
	const version = Array.isArray(versions)
		? versions
				.toSorted((a: string, b: string) => a.localeCompare(b, 'en', { numeric: true }))
				.at(edge === 'lowest' ? 0 : -1)
		: versions;
	if (typeof version !== 'string') {
		throw new Error(`No published version of ${name} satisfies "${range}".`);
	}
	return version;
}
