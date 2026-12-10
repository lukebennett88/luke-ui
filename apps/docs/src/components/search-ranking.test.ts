import { describe, expect, test } from 'vite-plus/test';
import { matchTier, rankSearch } from './search-ranking.js';
import type { SearchIndexData } from './search-ranking.js';

function page(id: string, title: string, breadcrumbs: Array<string> = []) {
	return { breadcrumbs, id, title, url: id };
}

const index: SearchIndexData = {
	pages: [
		page('/docs/color', 'Colour', ['Docs', 'Theming']),
		page('/components/primitives/button', 'Button primitive', ['Components', 'Primitives']),
		page('/components/actions/button', 'Button', ['Components', 'Actions']),
		page('/components/overlays/dialog', 'Dialog', ['Components', 'Overlays']),
		page('/components/actions/icon-button', 'Icon Button', ['Components', 'Actions']),
	],
	headings: [
		{
			pageId: '/components/overlays/dialog',
			text: 'Close button',
			url: '/components/overlays/dialog#close-button',
		},
		{
			pageId: '/components/actions/button',
			text: 'Pending and Actions',
			url: '/components/actions/button#pending-and-actions',
		},
	],
	// The engine scores a short paragraph with the exact word "but" above every title.
	bodyHits: [
		{
			pageId: '/docs/color',
			score: 7.25,
			text: 'warning: needs attention but has not failed.',
			url: '/docs/color#semantic-roles',
		},
		{
			pageId: '/components/actions/button',
			score: 2.8,
			text: 'Set isDisabled only when the action is unavailable. Disabled buttons are skipped.',
			url: '/components/actions/button#disabled',
		},
	],
};

describe('matchTier', () => {
	test('scores an exact title above a prefix, a word prefix, and a substring', () => {
		const terms = ['button'];
		expect(matchTier('Button', terms)).toBe(4);
		expect(matchTier('Button primitive', terms)).toBe(3);
		expect(matchTier('Icon Button', terms)).toBe(2);
		expect(matchTier('ComboboxClearButtonProps', terms)).toBe(1);
		expect(matchTier('Dialog', terms)).toBe(0);
	});
});

describe('rankSearch', () => {
	test('ranks title matches above a page whose body matches best', () => {
		const ids = rankSearch(index, 'but').map((result) => result.id);

		expect(ids.slice(0, 3)).toEqual([
			'/components/actions/button',
			'/components/primitives/button',
			'/components/actions/icon-button',
		]);
		expect(ids.indexOf('/docs/color')).toBeGreaterThan(ids.indexOf('/components/overlays/dialog'));
	});

	test('ranks a heading match above a body-only match', () => {
		const ids = rankSearch(index, 'but').map((result) => result.id);

		expect(ids.indexOf('/components/overlays/dialog')).toBeLessThan(ids.indexOf('/docs/color'));
	});

	test('shows only the matched headings for a page whose title matched', () => {
		const [button] = rankSearch(index, 'button');

		expect(button?.id).toBe('/components/actions/button');
		expect(button?.hits).toEqual([]);
	});

	test('names the section a body hit sits under', () => {
		const dialog = rankSearch(index, 'close').find(
			(result) => result.id === '/components/overlays/dialog',
		);
		const color = rankSearch(index, 'attention').find((result) => result.id === '/docs/color');

		expect(dialog?.hits).toEqual([
			{ kind: 'heading', text: 'Close button', url: '/components/overlays/dialog#close-button' },
		]);
		expect(color?.hits[0]).toMatchObject({ kind: 'text', url: '/docs/color#semantic-roles' });
	});

	test('keeps repeated text once per destination before capping hits', () => {
		const passage = {
			pageId: '/docs/color',
			score: 5,
			text: 'This example uses semantic roles.',
			url: '/docs/color#first',
		};
		const repeated: SearchIndexData = {
			...index,
			bodyHits: [
				passage,
				{ ...passage, score: 4 },
				{ ...passage, score: 3, url: '/docs/color#second' },
			],
		};

		expect(rankSearch(repeated, 'semantic')[0]?.hits.map(({ url }) => url)).toEqual([
			'/docs/color#first',
			'/docs/color#second',
		]);
	});

	test('keeps at most two hits per page and returns nothing for a blank query', () => {
		const crowded: SearchIndexData = {
			...index,
			bodyHits: Array.from({ length: 5 }, (_, n) => ({
				pageId: '/docs/color',
				score: n,
				text: `Paragraph ${n} mentions semantic roles.`,
				url: `/docs/color#part-${n}`,
			})),
		};

		expect(rankSearch(crowded, 'semantic')[0]?.hits).toHaveLength(2);
		expect(rankSearch(index, '   ')).toEqual([]);
	});
});
