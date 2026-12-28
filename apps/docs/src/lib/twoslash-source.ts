import type { transformerTwoslash as createTwoslashTransformer } from 'fumadocs-twoslash';

/** A sample names the compiler error it expects on the line after this comment. */
const EXPECT_ERROR_LINE = /^[ \t]*\/\/ @ts-expect-error TS(\d+)[^\n]*\n/gm;

/**
 * Fumadocs' own transformer type, which declares `_fd_prepare`. The `shiki/core` type lacks it when
 * Fumadocs resolves another version of `@shikijs/types`.
 */
type TwoslashTransformer = ReturnType<typeof createTwoslashTransformer>;

export interface TwoslashSource {
	code: string;
	meta: Record<string, unknown>;
	transformer: TwoslashTransformer;
}

// Reuse each compiler across rebuilds.
const transformers = new Map<string, TwoslashTransformer>();

/** Prepares a sample and checks that TypeScript reports the expected errors. */
export async function prepareTwoslashSource(path: string, source: string): Promise<TwoslashSource> {
	const errors = [...source.matchAll(EXPECT_ERROR_LINE)].map((match) => Number(match[1]));
	if (errors.length === 0) {
		throw new Error(`${path} needs a "// @ts-expect-error TS<code>" line to show with Twoslash`);
	}

	const { transformerTwoslash } = await import('fumadocs-twoslash');
	const key = errors.join(',');
	const transformer =
		transformers.get(key) ??
		transformerTwoslash({
			explicitTrigger: false,
			twoslashOptions: {
				compilerOptions: {
					jsx: 'react-jsx',
					module: 'esnext',
					moduleResolution: 'bundler',
					strict: true,
					target: 'esnext',
					types: [],
				},
				handbookOptions: { errors, noStaticSemanticInfo: true },
			},
		});
	transformers.set(key, transformer);
	const code = source.replace(EXPECT_ERROR_LINE, '');
	const meta: {
		_twoslash?: {
			analysis?:
				| { status: 'fulfilled'; value: { nodes: Array<{ type: string; code?: number }> } }
				| { status: 'rejected'; reason: unknown };
		};
	} = {};
	// Fumadocs normally runs this asynchronous hook before Shiki highlights the code.
	await transformer._fd_prepare?.(code, { lang: 'tsx', meta });
	const analysis = meta._twoslash?.analysis;
	if (!analysis) throw new Error(`Twoslash did not analyze ${path}`);
	if (analysis.status === 'rejected') throw analysis.reason;
	const reported = new Set(
		analysis.value.nodes.filter((node) => node.type === 'error').map((node) => node.code),
	);
	const missing = errors.filter((errorCode) => !reported.has(errorCode));
	if (missing.length > 0)
		throw new Error(`${path} did not report expected errors: ${missing.join(', ')}`);
	return { code, meta, transformer };
}
