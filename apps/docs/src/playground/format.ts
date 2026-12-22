import type * as EstreePlugin from 'prettier/plugins/estree';
import type * as TypeScriptPlugin from 'prettier/plugins/typescript';
import type * as Prettier from 'prettier/standalone';

/** The docs playground's Prettier style, matching the repo's own formatting. */
const FORMAT_OPTIONS = {
	arrowParens: 'always',
	bracketSameLine: false,
	bracketSpacing: true,
	jsxSingleQuote: false,
	printWidth: 100,
	quoteProps: 'as-needed',
	semi: true,
	singleAttributePerLine: false,
	singleQuote: true,
	tabWidth: 2,
	trailingComma: 'all',
	useTabs: true,
} as const;

/**
 * Formats playground source with Prettier's TypeScript parser. Returns `null` when the source does
 * not parse.
 *
 * Prettier loads on the first call. A failed load rejects and the next call retries it.
 */
export async function formatDocsPlaygroundSource(source: string): Promise<string | null> {
	const { prettier, typescript, estree } = await loadPrettier();
	try {
		return await prettier.format(source, {
			...FORMAT_OPTIONS,
			parser: 'typescript',
			plugins: [typescript, estree],
		});
	} catch {
		return null;
	}
}

type PrettierModules = {
	estree: typeof EstreePlugin;
	prettier: typeof Prettier;
	typescript: typeof TypeScriptPlugin;
};

let modulesPromise: Promise<PrettierModules> | undefined;

function loadPrettier(): Promise<PrettierModules> {
	if (!modulesPromise) {
		modulesPromise = Promise.all([
			import('prettier/standalone'),
			import('prettier/plugins/typescript'),
			import('prettier/plugins/estree'),
		])
			.then(([prettier, typescript, estree]) => ({ estree, prettier, typescript }))
			.catch((error: unknown) => {
				modulesPromise = undefined;
				throw error;
			});
	}
	return modulesPromise;
}
