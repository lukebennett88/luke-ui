import { decodeCodeHash, encodeDocsPlaygroundHash } from './hash.js';

const CODE_DEBOUNCE_MS = 300;

export type CreatePlaygroundHistoryOptions = {
	/** The code for a history entry whose hash holds no usable code. */
	defaultCode: string;
	/** Returns the live editor code. */
	getCode: () => string;
	/** Adds a history entry with this hash. */
	pushHash: (hash: string) => void;
	/** Replaces the editor's code as one undoable edit. */
	replaceCode: (code: string) => void;
	/** Rewrites the hash of the current history entry. */
	replaceHash: (hash: string) => void;
	/** Opens code in the editor with a fresh undo history. */
	resetCode: (code: string) => void;
	showPreview: (code: string) => void;
};

export type PlaygroundHistory = {
	/** Drops the pending update, for when the current entry stops being the edited one. */
	cancel: () => void;
	/** Updates the current entry and the preview once the editor's code settles. */
	handleChange: () => void;
	/**
	 * Loads a template, first saving code that is not pristine in its own history entry. Returns
	 * `false`, and does nothing, when the editor already holds the template.
	 */
	loadTemplate: (source: string, isPristine: (code: string) => boolean) => boolean;
	/** Restores the code of the history entry that the browser moved to. */
	restore: (hash: string) => void;
};

/**
 * Keeps the editor, the preview, and the browser history entry in agreement. The host reports
 * editor changes and navigation, and supplies every side effect.
 */
export function createPlaygroundHistory(
	options: CreatePlaygroundHistoryOptions,
): PlaygroundHistory {
	let timer: ReturnType<typeof setTimeout> | undefined;

	function cancel(): void {
		clearTimeout(timer);
	}

	function handleChange(): void {
		cancel();
		timer = setTimeout(() => {
			const code = options.getCode();
			options.replaceHash(encodeDocsPlaygroundHash(code));
			options.showPreview(code);
		}, CODE_DEBOUNCE_MS);
	}

	function loadTemplate(source: string, isPristine: (code: string) => boolean): boolean {
		const previous = options.getCode();
		if (previous === source) return false;

		const hash = encodeDocsPlaygroundHash(source);
		const needsOwnEntry = !isPristine(previous);
		if (needsOwnEntry) options.replaceHash(encodeDocsPlaygroundHash(previous));
		options.replaceCode(source);
		// After the edit, because the editor reports it as a change. A late preview update would reset
		// a preview that someone has started to use.
		cancel();
		if (needsOwnEntry) options.pushHash(hash);
		else options.replaceHash(hash);
		options.showPreview(source);
		return true;
	}

	function restore(hash: string): void {
		const code = decodeCodeHash(hash) ?? options.defaultCode;
		options.resetCode(code);
		// After the reset, because the editor reports it as a change.
		cancel();
		options.showPreview(code);
	}

	return { cancel, handleChange, loadTemplate, restore };
}
