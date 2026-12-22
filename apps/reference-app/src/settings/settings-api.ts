import { preferenceUpdateSchema } from './preferences/schema.js';
import type { Preferences } from './preferences/schema.js';
import { profileUpdateSchema } from './profile/schema.js';
import type { ProfileUpdate } from './profile/schema.js';
import { DEFAULT_SETTINGS, settingsSchema } from './schemas.js';
import type { Settings } from './schemas.js';

const STORAGE_KEY = 'reference-app.settings';

const LATENCY_MS = 280;

class SettingsMutationError extends Error {
	fieldErrors?: Record<string, string>;

	constructor(message: string, fieldErrors?: Record<string, string>) {
		super(message);
		this.fieldErrors = fieldErrors;
	}
}

export const settingsApi = {
	async clearLocalSettings(): Promise<void> {
		await wait();
		try {
			localStorage.removeItem(STORAGE_KEY);
		} catch {
			throw new Error('Could not clear saved settings. Enable browser storage and try again.');
		}
	},
	async getSettings(): Promise<Settings> {
		await wait();
		return readRaw();
	},
	async updatePreferences(patch: Partial<Preferences>): Promise<Settings> {
		await wait();
		const parsed = preferenceUpdateSchema.safeParse(patch);
		if (!parsed.success) {
			throw new SettingsMutationError(
				parsed.error.issues[0]?.message ?? 'Check the preference and try again.',
			);
		}
		const current = readRaw();
		const next = { ...current, preferences: { ...current.preferences, ...parsed.data } };
		writeRaw(next);
		return next;
	},
	async updateProfile(patch: ProfileUpdate): Promise<Settings> {
		await wait();
		const parsed = profileUpdateSchema.safeParse(patch);
		if (!parsed.success) {
			throw profileValidationError(parsed.error.issues);
		}
		if (parsed.data.username === 'taken') {
			throw new SettingsMutationError('Check the highlighted fields.', {
				username: 'Username is taken',
			});
		}
		const current = readRaw();
		const next = { ...current, profile: { ...current.profile, ...parsed.data } };
		writeRaw(next);
		return next;
	},
};

/** Returns the field's server error when there is one, otherwise the mutation's message. */
export function settingsMutationErrorMessage(error: unknown, field?: string) {
	if (error instanceof SettingsMutationError) {
		return (field ? error.fieldErrors?.[field] : undefined) ?? error.message;
	}
	if (error instanceof Error) return error.message;
	return;
}

function readRaw(): Settings {
	const raw = (() => {
		try {
			return localStorage.getItem(STORAGE_KEY);
		} catch {
			throw new Error('Could not read saved settings. Enable browser storage and try again.');
		}
	})();
	if (!raw) return structuredClone(DEFAULT_SETTINGS);
	try {
		const parsed = settingsSchema.safeParse(JSON.parse(raw));
		return parsed.success ? parsed.data : structuredClone(DEFAULT_SETTINGS);
	} catch {
		return structuredClone(DEFAULT_SETTINGS);
	}
}

function writeRaw(settings: Settings) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
	} catch {
		throw new Error('Could not save settings. Check browser storage space and try again.');
	}
}

async function wait() {
	await new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
}

function profileValidationError(issues: Array<{ message: string; path: Array<PropertyKey> }>) {
	const fieldErrors: Record<string, string> = {};
	for (const issue of issues) {
		const field = issue.path[0];
		if (typeof field === 'string') fieldErrors[field] ??= issue.message;
	}
	if (Object.keys(fieldErrors).length === 0) {
		return new SettingsMutationError(issues[0]?.message ?? 'Check the highlighted fields.');
	}
	return new SettingsMutationError('Check the highlighted fields.', fieldErrors);
}
