import { onTestFinished } from 'vite-plus/test';

/**
 * Records, whenever focus moves into or within a dialog, the text its `aria-describedby` resolves to
 * at that moment. A reference to a missing element contributes an empty string.
 */
export function recordFocusDescriptions(): Array<string | null> {
	const descriptions: Array<string | null> = [];
	const listener = (event: FocusEvent) => {
		if (!(event.target instanceof Element)) return;
		const dialog = event.target.closest('[role="dialog"], [role="alertdialog"]');
		if (dialog == null) return;
		const ids = dialog.getAttribute('aria-describedby');
		descriptions.push(
			ids == null
				? null
				: ids
						.split(' ')
						.map((id) => document.getElementById(id)?.textContent ?? '')
						.join(' '),
		);
	};
	document.addEventListener('focusin', listener);
	onTestFinished(() => {
		document.removeEventListener('focusin', listener);
	});
	return descriptions;
}
