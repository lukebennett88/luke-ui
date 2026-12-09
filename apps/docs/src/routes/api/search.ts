import { createFileRoute } from '@tanstack/react-router';
import { createFromSource } from 'fumadocs-core/search/server';
import { cleanStructuredData, createBreadcrumbs } from '../../components/search-index';
import { source } from '../../lib/source';

const server = createFromSource(source, {
	// Strip MDX from each page's text and give it a breadcrumb that names its section and group.
	async buildIndex(page) {
		const title = page.data.title ?? page.url;
		return {
			breadcrumbs: createBreadcrumbs({
				title,
				tree: source.getPageTree(page.locale),
				url: page.url,
			}),
			description: page.data.description,
			id: page.url,
			structuredData: cleanStructuredData(page.data.structuredData),
			title,
			url: page.url,
		};
	},
	// https://docs.orama.com/docs/orama-js/supported-languages
	language: 'english',
});

export const Route = createFileRoute('/api/search')({
	server: {
		handlers: {
			GET: () => server.staticGET(),
		},
	},
});
