import { readFileSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';
import { readFrontmatter } from './docs-frontmatter.js';
import { findMdxFiles } from './docs-mdx-files.js';
import { exampleBlockSources } from './example-block-sources.js';

interface ComponentDocContractOptions {
	docsDir: string;
}

export function findComponentDocContractIssues({
	docsDir,
}: ComponentDocContractOptions): Array<string> {
	const resolvedDocsDir = resolve(docsDir);
	const issues: Array<string> = [];

	for (const guidePath of findComponentGuides(resolvedDocsDir)) {
		const relativeGuidePath = relative(resolvedDocsDir, guidePath);
		const guide = readFileSync(guidePath, 'utf8');

		// Only a component guide declares a package `source:`.
		if (readFrontmatter(guide).source === undefined) continue;

		const componentName = basename(guidePath, '.mdx');
		const expectedExamples = [`${componentName}/basic`];
		if (relativeGuidePath.startsWith('primitives/')) {
			expectedExamples.push(`${componentName}-primitive/basic`);
		}
		const primaryExample = exampleBlockSources(guide)[0];

		if (primaryExample === undefined || !expectedExamples.includes(primaryExample)) {
			issues.push(
				`${relativeGuidePath}: primary example must use ${expectedExamples.join(' or ')}`,
			);
		}
	}

	return issues;
}

/**
 * Authored guides are `<group>/<name>.mdx`. The caller skips files that do not
 * declare `source:`.
 */
function findComponentGuides(directory: string): Array<string> {
	return findMdxFiles(directory).filter((file) => dirname(dirname(file)) === directory);
}
