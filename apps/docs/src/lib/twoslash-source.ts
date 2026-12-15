import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import type { ShikiTransformer } from 'shiki/core';

/**
 * A `// @ts-expect-error TS2322` line keeps the repository's type check passing for a sample that
 * shows an error on purpose. It names the code Twoslash must reproduce on the line that follows.
 */
const EXPECT_ERROR_LINE = /^[ \t]*\/\/ @ts-expect-error TS(\d+)[^\n]*\n/gm;

export interface TwoslashSource {
	/** The source without its `@ts-expect-error` lines, as the page shows it. */
	code: string;
	transformer: ShikiTransformer;
}

// One compiler environment serves every Twoslash sample in a build.
let twoslasher: ReturnType<typeof createTwoslasherForDocs> | undefined;

/**
 * Prepares a sample for Twoslash, which renders the real compiler's errors inline.
 *
 * The repository type-checks with TypeScript 7, which has no JavaScript API, so Twoslash runs on
 * the `typescript-6` dev dependency with that version's lib files. Twoslash fails the build when
 * the compiler does not report exactly the codes the sample expects.
 */
export async function prepareTwoslashSource(path: string, source: string): Promise<TwoslashSource> {
	const errors = [...source.matchAll(EXPECT_ERROR_LINE)].map((match) => Number(match[1]));
	if (errors.length === 0) {
		throw new Error(`${path} needs a "// @ts-expect-error TS<code>" line to show with Twoslash`);
	}

	twoslasher ??= createTwoslasherForDocs();
	const [{ createTransformerFactory, rendererRich }, ts, instance] = await Promise.all([
		import('@shikijs/twoslash/core'),
		import('typescript-6'),
		twoslasher,
	]);

	return {
		code: source.replace(EXPECT_ERROR_LINE, ''),
		transformer: createTransformerFactory(
			instance,
			rendererRich({ errorRendering: 'line' }),
		)({
			explicitTrigger: false,
			twoslashOptions: {
				compilerOptions: {
					jsx: ts.default.JsxEmit.ReactJSX,
					module: ts.default.ModuleKind.ESNext,
					moduleResolution: ts.default.ModuleResolutionKind.Bundler,
					strict: true,
					target: ts.default.ScriptTarget.ESNext,
					types: [],
				},
				handbookOptions: { errors },
				// Errors only. Hover information would add markup for every identifier.
				shouldGetHoverInfo: () => false,
			},
		}),
	};
}

async function createTwoslasherForDocs() {
	const [{ createTwoslasher }, ts] = await Promise.all([
		import('twoslash'),
		import('typescript-6'),
	]);
	const require = createRequire(import.meta.url);
	return createTwoslasher({
		tsLibDirectory: dirname(require.resolve('typescript-6/lib/lib.d.ts')),
		// Twoslash types its option with its own `typescript` peer, which resolves to version 7.
		tsModule: ts.default as unknown as NonNullable<
			Parameters<typeof createTwoslasher>[0]
		>['tsModule'],
	});
}
