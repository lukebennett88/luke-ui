import { useEffect, useRef, useState } from 'react';

/** How long a copy control shows its "Copied" or error feedback before reverting. */
const COPY_FEEDBACK_DURATION_MS = 1500;

/** Which copy control is showing feedback, and whether its write succeeded. */
export interface ClipboardFeedbackStatus<Key extends string> {
	key: Key;
	state: 'copied' | 'error';
}

/**
 * Tracks the feedback for one copy button. `onCopy` writes to the clipboard. The state is `idle`
 * while it runs, then `copied` or `error` for a short delay.
 */
export function useCopyButton(
	onCopy: () => unknown,
): readonly [ClipboardFeedbackStatus<string>['state'] | 'idle', () => void] {
	const { run, status } = useCopyStatus<'button'>();

	return [
		status?.state ?? 'idle',
		() => {
			void run('button', onCopy);
		},
	];
}

/**
 * Copies text and tracks the feedback for the control that asked. `status` names the control by
 * `key` and reverts to `null` after a short delay. `announcement` is text for a polite live region,
 * and it stays after `status` reverts so a screen reader is not interrupted. A failed write keeps
 * the text in the announcement, so it can still be copied by hand.
 */
export function useClipboardFeedback<Key extends string>() {
	const { announcement, run, status } = useCopyStatus<Key>();

	function copy(key: Key, text: string) {
		return run(
			key,
			() => navigator.clipboard.writeText(text),
			(state) =>
				state === 'copied'
					? `Copied ${text}`
					: `Couldn't copy automatically. Please copy manually: ${text}.`,
		);
	}

	return { announcement, copy, status };
}

/**
 * Runs a clipboard write and holds its outcome. Only the latest write reports, so a slow earlier one
 * cannot replace it, and nothing is set or scheduled after unmount.
 */
function useCopyStatus<Key extends string>() {
	const [{ announcement, status }, setFeedback] = useState<{
		announcement: string;
		status: ClipboardFeedbackStatus<Key> | null;
	}>({ announcement: '', status: null });
	const attemptRef = useRef(0);
	const timeoutRef = useRef<number>(undefined);

	useEffect(() => {
		const attempts = attemptRef;
		return () => {
			attempts.current++;
			window.clearTimeout(timeoutRef.current);
		};
	}, []);

	async function run(
		key: Key,
		write: () => unknown,
		announce?: (state: ClipboardFeedbackStatus<Key>['state']) => string,
	) {
		const attempt = ++attemptRef.current;
		window.clearTimeout(timeoutRef.current);
		// Empty the live region so a repeat result can be announced again.
		setFeedback({ announcement: '', status: null });

		let state: ClipboardFeedbackStatus<Key>['state'] = 'copied';
		try {
			// Called before the first `await`, so the write keeps the press's user activation.
			await write();
		} catch {
			// Let the cleared feedback render even if the write throws synchronously.
			await Promise.resolve();
			state = 'error';
		}
		if (attempt !== attemptRef.current) return;

		setFeedback({ announcement: announce?.(state) ?? '', status: { key, state } });
		timeoutRef.current = window.setTimeout(() => {
			setFeedback((feedback) => ({ ...feedback, status: null }));
		}, COPY_FEEDBACK_DURATION_MS);
	}

	return { announcement, run, status };
}
