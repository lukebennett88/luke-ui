// Default import + destructure because lz-string is CommonJS — named imports
// fail static analysis in Vite's SSR module runner.
import lzString from 'lz-string';
import { encodeShape } from './playground-editor-shape.js';

const { compressToEncodedURIComponent, decompressFromEncodedURIComponent } = lzString;

const CODE_HASH_PARAM = 'code';

/**
 * Returns the URL hash value (without the leading `#`) of a playground link to `code`. The `shape`
 * param lets the pre-hydration skeleton script mirror the shared code.
 */
export function encodeDocsPlaygroundHash(code: string): string {
	return new URLSearchParams({
		[CODE_HASH_PARAM]: compressToEncodedURIComponent(code),
		shape: encodeShape(code),
	}).toString();
}

/**
 * Decodes playground code from a URL hash (with or without the leading `#`).
 * Returns `null` when the hash has no `code` param, or when the param cannot
 * be decoded back into code, including malformed input that `lz-string` throws
 * on or decodes to `''`. `encodeDocsPlaygroundHash('')` still round-trips
 * to `''`, because empty code compresses to the non-empty string `'Q'`.
 */
export function decodeCodeHash(hash: string): string | null {
	const params = new URLSearchParams(getHashFragment(hash));
	const compressed = params.get(CODE_HASH_PARAM);
	if (compressed === null) return null;

	try {
		const code = decompressFromEncodedURIComponent(compressed);
		// `lz-string` also returns `''` for some malformed input.
		if (code === '' && compressed !== compressToEncodedURIComponent('')) return null;
		return code;
	} catch {
		return null;
	}
}

function getHashFragment(hash: string): string {
	const value = hash.trim();
	return value.startsWith('#') ? value.slice(1) : value;
}
