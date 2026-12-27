import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test';
import { copyMarkdown } from './copy-markdown.js';

let clipboardText: string;
let pressActive: boolean;

/** Stands in for the browser rule that a write must start while the press is active. */
async function writeText(text: string | Promise<string>) {
	if (!pressActive) throw new DOMException('No user activation', 'NotAllowedError');
	clipboardText = await text;
}

beforeEach(() => {
	clipboardText = 'previous';
	vi.stubGlobal(
		'ClipboardItem',
		class {
			constructor(readonly data: Record<string, Promise<string>>) {}
		},
	);
	vi.stubGlobal('navigator', {
		clipboard: {
			write: ([item]: [{ data: { 'text/plain': Promise<string> } }]) =>
				writeText(item.data['text/plain']),
			writeText,
		},
	});
});

afterEach(() => {
	vi.unstubAllGlobals();
});

/** Presses copy, and answers the fetch only after the press has expired. */
function copyWithLateResponse(response: Response) {
	let respond = (_response: Response) => {};
	const pending = new Promise<Response>((resolve) => {
		respond = resolve;
	});
	vi.stubGlobal('fetch', () => pending);
	pressActive = true;
	const copied = copyMarkdown('/docs/color.md');
	pressActive = false;
	respond(response);
	return copied;
}

test('copies the Markdown when the response arrives after the press has expired', async () => {
	await copyWithLateResponse(new Response('# Colour'));

	expect(clipboardText).toBe('# Colour');
});

test('rejects a failed response and keeps the previous clipboard text', async () => {
	await expect(copyWithLateResponse(new Response('Server error', { status: 500 }))).rejects.toThrow(
		'500',
	);

	expect(clipboardText).toBe('previous');
});
