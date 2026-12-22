import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { replaceSource } from 'fumadocs-core/mdx-plugins/stringifier';
import { visit } from 'unist-util-visit';

interface MdastRoot {
	type: 'root';
}

interface MdxJsxElement {
	attributes: Array<{ name?: string; value?: unknown }>;
	name: string | null;
	position?: { start: { line: number } };
	type: string;
}

/** Directory each tag's `src` resolves against, below `apps/docs`. */
const SOURCE_DIRS = new Map([
	['ExampleBlock', 'src/examples'],
	['SourceCodeBlock', 'src/samples'],
]);

/**
 * Records Markdown for `<ExampleBlock>` and `<SourceCodeBlock>` so processed Markdown and
 * `llms-full.txt` carry the source those tags render, instead of a literal JSX tag. A tag with no
 * `src`, or whose file is missing, fails the page.
 */
export function remarkInlineExampleSource() {
	return (tree: MdastRoot, file: Parameters<typeof replaceSource>[0] & { path?: string }) => {
		visit(tree, (node: { type: string }) => {
			if (node.type !== 'mdxJsxFlowElement' && node.type !== 'mdxJsxTextElement') return;
			const { attributes, name, position } = node as MdxJsxElement;
			const sourceDir = SOURCE_DIRS.get(name ?? '');
			if (sourceDir === undefined) return;

			const location = `${file.path}:${position?.start.line}`;
			const src = attributes.find((attribute) => attribute.name === 'src')?.value;
			if (typeof src !== 'string') {
				throw new Error(`${location}: <${name}> requires a string \`src\` prop`);
			}

			// A `.ts` sample names its extension. Every other `src` is a `.tsx` file.
			const path = `${sourceDir}/${src.endsWith('.ts') ? src : `${src}.tsx`}`;
			const markdown = `apps/docs/${path}\n\n\`\`\`tsx\n${readSource(path, location)}\n\`\`\``;
			replaceSource(file, node as Parameters<typeof replaceSource>[1], markdown);
		});
	};
}

function readSource(path: string, location: string): string {
	try {
		return readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8').trimEnd();
	} catch (cause) {
		throw new Error(`${location}: no example file at ${path}`, { cause });
	}
}
