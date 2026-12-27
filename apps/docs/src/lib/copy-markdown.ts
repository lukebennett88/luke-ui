/**
 * Fetches a page's Markdown and copies it. Call it directly from a press. Safari and Chrome reject a
 * clipboard write that starts too long after the press, so the write starts first and the clipboard
 * item waits for the fetch. A failed fetch rejects the write and leaves the clipboard unchanged.
 */
export function copyMarkdown(markdownUrl: string) {
	return navigator.clipboard.write([
		new ClipboardItem({ 'text/plain': fetchMarkdown(markdownUrl) }),
	]);
}

async function fetchMarkdown(markdownUrl: string) {
	const res = await fetch(markdownUrl);
	if (!res.ok) throw new Error(`Failed to fetch ${markdownUrl}: ${res.status}`);
	return res.text();
}
