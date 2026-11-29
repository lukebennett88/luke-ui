import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { GeneratedDoc, Generator } from 'fumadocs-typescript';
import { generateHash } from 'fumadocs-typescript';
import { NATIVE_PROPS_FORWARDING_KEY, renderNativePropsNote } from '../component-prop-groups.js';
import {
	filterGeneratedDoc,
	getSharedPropProject,
	loadExportedPropDeclaration,
	lukeUiReactSrcDir,
	typeForwardsDomProps,
} from './component-prop-analysis.js';
import type { LiveTypescriptGeneratorOptions } from './create-live-typescript-generator.js';
import { createLiveTypescriptGenerator } from './create-live-typescript-generator.js';
import { enrichGeneratedDocTypes } from './enrich-generated-doc-types.js';
import { hashTypescriptSourceGraph } from './typescript-source-graph.js';

const thisModulePath = fileURLToPath(import.meta.url);

interface GenerateDocumentationOptions {
	basePath?: string;
}

/**
 * Wraps the fumadocs generator to remove generic DOM props from component Props tables, restore their
 * declared types, and collect the definitions those types name.
 */
export function createComponentPropsGenerator(
	options: LiveTypescriptGeneratorOptions = {},
): Generator {
	return createLiveTypescriptGenerator({
		...options,
		// The ts-morph analysis below costs far more than a cache read, so the cache holds its output.
		postprocess: enrichComponentPropsDocs,
		postprocessKey: enrichmentCacheKey(),
	});
}

/**
 * Changes when the enrichment code or an installed package changes. The analysis resolves types from
 * dependencies such as `react-aria-components`, which the entry's relative import graph does not
 * cover.
 */
function enrichmentCacheKey(): string {
	const codeHash = hashTypescriptSourceGraph(thisModulePath, readFileSync(thisModulePath, 'utf8'));
	const lockfile = readFileIfPresent(
		fileURLToPath(new URL('../../../../../pnpm-lock.yaml', import.meta.url)),
	);
	return generateHash(`${codeHash}:${lockfile ?? ''}`);
}

function readFileIfPresent(filePath: string): string | undefined {
	try {
		return readFileSync(filePath, 'utf8');
	} catch {
		return undefined;
	}
}

async function enrichComponentPropsDocs(
	docs: Array<GeneratedDoc>,
	file: { path?: string },
	name: string | undefined,
	generateOptions: unknown = {},
): Promise<Array<GeneratedDoc>> {
	const basePath = (generateOptions as GenerateDocumentationOptions).basePath;
	if (name === undefined || file.path === undefined || basePath === undefined) {
		return docs;
	}

	const repoRoot = basePath;
	const project = await getSharedPropProject(repoRoot);
	const declaration = loadExportedPropDeclaration(
		project,
		repoRoot,
		relativeRepoPath(repoRoot, file.path),
		name,
	);
	if (declaration === undefined) return docs;

	const reactSrcDir = lukeUiReactSrcDir(repoRoot);
	const checker = project.getTypeChecker().compilerObject;
	const forwardsDomProps = typeForwardsDomProps(declaration, reactSrcDir);
	return docs.map((doc) =>
		enrichGeneratedDocTypes(
			markNativePropsForwarding(
				filterGeneratedDoc(doc, declaration, reactSrcDir),
				name,
				forwardsDomProps,
			),
			declaration,
			reactSrcDir,
			checker,
		),
	);
}

/**
 * Appends a reserved entry carrying the native-props note markdown, so the client-side table can
 * render it without importing the ts-morph analysis that decided the type forwards DOM props.
 */
function markNativePropsForwarding(
	doc: GeneratedDoc,
	exportName: string,
	forwardsDomProps: boolean,
): GeneratedDoc {
	if (!forwardsDomProps) return doc;

	return {
		...doc,
		entries: [
			...doc.entries,
			{
				deprecated: false,
				description: renderNativePropsNote(exportName),
				name: NATIVE_PROPS_FORWARDING_KEY,
				required: true,
				simplifiedType: '',
				tags: [],
				type: '',
			},
		],
	};
}

function relativeRepoPath(repoRoot: string, absolutePath: string): string {
	return absolutePath.startsWith(`${repoRoot}/`)
		? absolutePath.slice(repoRoot.length + 1)
		: absolutePath;
}
