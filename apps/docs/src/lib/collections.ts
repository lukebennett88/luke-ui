import { pageSchema } from 'fumadocs-core/source/schema';
import { defineDocs } from 'fumadocs-mdx/macro';
import * as z from 'zod';

export const docs = defineDocs({
	dir: 'content/docs',
	docs: {
		postprocess: {
			// String output preserves the Markdown plugins record with `replaceSource`.
			includeProcessedMarkdown: { output: 'string' },
		},
		schema: pageSchema.extend({
			/**
			 * Which page-action links to show. `edit` keeps only Edit on GitHub on generated indexes,
			 * hiding React Aria, Source, and Markdown actions.
			 */
			pageActions: z.enum(['all', 'edit']).optional(),
			/** Full URL to this component's React Aria Components docs page, when it genuinely wraps one. */
			reactAria: z.string().optional(),
			/** Repo-relative path to this component's public module, e.g. `packages/@luke-ui/react/src/exports/button.ts`. */
			source: z.string().optional(),
		}),
	},
});
