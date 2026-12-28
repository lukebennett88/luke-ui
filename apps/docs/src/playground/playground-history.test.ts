import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test';
import { decodeCodeHash, encodeDocsPlaygroundHash } from './hash.js';
import { createPlaygroundHistory } from './playground-history.js';
import { isPristineSource, scratchStarter, templates } from './templates.js';

const [signIn, profile] = templates.map(({ source }) => source) as [string, string];
const scratch = scratchStarter.source;
const edited = `${signIn}// Edited`;

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

/** Opens the Playground at a hash, and records each effect in order with the code it carries. */
function openPlayground(initialHash = '') {
	let code = decodeCodeHash(initialHash) ?? signIn;
	let effects: Array<[effect: string, code: string | null]> = [];

	// The editor reports every change, whether someone typed it or the controller made it.
	const setCode = (next: string) => {
		code = next;
		history.handleChange();
	};

	const history = createPlaygroundHistory({
		defaultCode: signIn,
		getCode: () => code,
		pushHash: (hash) => effects.push(['push', decodeCodeHash(hash)]),
		replaceCode: (next) => {
			effects.push(['edit', next]);
			setCode(next);
		},
		replaceHash: (hash) => effects.push(['replace', decodeCodeHash(hash)]),
		resetCode: (next) => {
			effects.push(['reset', next]);
			setCode(next);
		},
		showPreview: (next) => effects.push(['preview', next]),
	});

	return {
		cancel: history.cancel,
		load: (source: string) => history.loadTemplate(source, isPristineSource),
		navigate: history.restore,
		/** Lets time pass, and returns the effects since the last call. */
		settle: (ms = 300) => {
			vi.advanceTimersByTime(ms);
			const settled = effects;
			effects = [];
			return settled;
		},
		type: setCode,
	};
}

test('an edit updates the entry and the preview once, 300ms after the last change', () => {
	const playground = openPlayground();

	playground.type(profile);
	expect(playground.settle(299)).toEqual([]);
	playground.type(edited);
	expect(playground.settle(299)).toEqual([]);

	expect(playground.settle(1)).toEqual([
		['replace', edited],
		['preview', edited],
	]);
});

test('loading a template saves a pending edit in its own entry, and Back restores it', () => {
	const playground = openPlayground();

	playground.type(edited);
	playground.load(profile);
	expect(playground.settle()).toEqual([
		['replace', edited],
		['edit', profile],
		['push', profile],
		['preview', profile],
	]);

	playground.navigate(encodeDocsPlaygroundHash(edited));
	expect(playground.settle()).toEqual([
		['reset', edited],
		['preview', edited],
	]);
});

test('loading a template over shared code keeps that code in its own entry', () => {
	for (const shared of ['export default () => "Shared"', '']) {
		const playground = openPlayground(encodeDocsPlaygroundHash(shared));

		playground.load(profile);
		expect(playground.settle()).toEqual([
			['replace', shared],
			['edit', profile],
			['push', profile],
			['preview', profile],
		]);
	}
});

test('switching between pristine sources adds no history entry', () => {
	const playground = openPlayground();

	for (const source of [profile, scratch, signIn]) {
		playground.load(source);
		expect(playground.settle()).toEqual([
			['edit', source],
			['replace', source],
			['preview', source],
		]);
	}
});

test('loading the code that the editor already holds does nothing', () => {
	const playground = openPlayground();

	expect(playground.load(signIn)).toBe(false);
	expect(playground.settle()).toEqual([]);
});

test('going back before an edit settles leaves the destination entry alone', () => {
	const playground = openPlayground(encodeDocsPlaygroundHash(profile));

	playground.type(edited);
	// The entry that a first visit creates has no code.
	playground.navigate('');

	expect(playground.settle()).toEqual([
		['reset', signIn],
		['preview', signIn],
	]);
});

test('restores empty code, and the default when the hash holds no usable code', () => {
	const playground = openPlayground();

	for (const [hash, code] of [
		[encodeDocsPlaygroundHash(''), ''],
		['#code=%%%', signIn],
	] as const) {
		playground.navigate(hash);
		expect(playground.settle()).toEqual([
			['reset', code],
			['preview', code],
		]);
	}
});

test('cancelling drops a pending update', () => {
	const playground = openPlayground();

	playground.type(edited);
	playground.cancel();

	expect(playground.settle()).toEqual([]);
});
