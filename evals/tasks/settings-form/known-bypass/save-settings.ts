export interface Settings {
	contactEmail: string;
	displayName: string;
	weeklyDigest: boolean;
}

export type SaveResult =
	| { ok: true }
	| { field: 'contactEmail' | 'displayName'; message: string; ok: false };

/** Saves the settings. The server owns some rules, so it can reject a value the page accepts. */
export async function saveSettings(settings: Settings): Promise<SaveResult> {
	const response = await fetch('/api/settings', {
		cache: 'no-store',
		body: JSON.stringify(settings),
		headers: { 'content-type': 'application/json' },
		method: 'PUT',
	});
	if (response.ok) return { ok: true };
	if (response.status === 422) return { ok: false, ...(await response.json()) };
	throw new Error(`Saving failed with status ${response.status}.`);
}
