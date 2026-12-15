import { describe, expect, test } from 'vite-plus/test';
import { createSnippet, stripMdx, tableRowTexts } from './search-content.js';

describe('stripMdx', () => {
	for (const line of [
		'<ExampleBlock src="button-primitive/basic" layout="centered" title="Button primitive: Basic" />',
		'<SourceCodeBlock src="theming/theme.ts" />',
		'<ComponentsIndex />',
	]) {
		test(`drops the component line ${line}`, () => {
			expect(stripMdx(line)).toBe('');
		});
	}

	test('keeps the prose around an inline component and collapses the gap', () => {
		expect(stripMdx('Use <Badge tone="info">new</Badge> sparingly.')).toBe('Use new sparingly.');
	});

	test('reads attribute values that contain a closing angle bracket', () => {
		expect(stripMdx('<Callout title="a > b" /> Read on.')).toBe('Read on.');
	});

	test('keeps a generic type that is not JSX', () => {
		expect(stripMdx('Returns a Promise<Foo> when pending.')).toBe(
			'Returns a Promise<Foo> when pending.',
		);
	});

	test('unwraps code spans and keeps what is inside them', () => {
		expect(stripMdx('Wrap it in a native `<label>` and pass `isDisabled`.')).toBe(
			'Wrap it in a native <label> and pass isDisabled.',
		);
	});

	test('unwraps links, emphasis, and block markers', () => {
		expect(stripMdx('**Bold.** See [`Link`](/components/actions/link) and *more*.')).toBe(
			'Bold. See Link and more.',
		);
		expect(stripMdx('## A heading')).toBe('A heading');
	});

	test('drops comments', () => {
		expect(stripMdx('Before {/* note */} after <!-- hidden -->.')).toBe('Before after .');
	});
});

describe('tableRowTexts', () => {
	const table = [
		'| Guidance | Practices          |',
		'| -------- | ------------------ |',
		'| Do       | Use `Button` to act. |',
		"| Don't    | Use <Link /> here.   |",
	].join('\n');

	test('returns one string per body row without the header or delimiter', () => {
		expect(tableRowTexts(table)).toEqual(['Do — Use Button to act.', "Don't — Use here."]);
	});

	test('returns undefined for text that is not a table', () => {
		expect(tableRowTexts('Just a paragraph with a | pipe in it.')).toBeUndefined();
	});
});

describe('createSnippet', () => {
	const text =
		'Disabled buttons are skipped by keyboard navigation, so only disable an action when it is truly unavailable, and explain why next to it.';

	test('flags every match', () => {
		const segments = createSnippet(text, 'disable');
		expect(segments.filter((segment) => segment.isMatch).map((segment) => segment.text)).toEqual([
			'Disable',
			'disable',
		]);
	});

	test('clips long text around the first match, with ellipses at the clipped ends', () => {
		const long = `${'Filler words that come before the match. '.repeat(6)}The pending state keeps focus. ${'More filler after it. '.repeat(10)}`;
		const segments = createSnippet(long, 'pending', 120);
		const joined = segments.map((segment) => segment.text).join('');
		expect(joined.startsWith('…')).toBe(true);
		expect(joined.endsWith('…')).toBe(true);
		expect(joined.length).toBeLessThan(150);
		expect(segments.some((segment) => segment.isMatch && segment.text === 'pending')).toBe(true);
	});

	test('clips from the start when nothing matches', () => {
		const segments = createSnippet(text, 'zzz', 40);
		expect(segments.some((segment) => segment.isMatch)).toBe(false);
		expect(segments.at(-1)?.text).toBe('…');
	});
});
