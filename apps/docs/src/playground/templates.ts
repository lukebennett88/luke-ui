import scratchStarterSource from './scratch-starter.tsx?raw';
import notificationSettings from './templates/notification-settings.tsx?raw';
import profileSettings from './templates/profile-settings.tsx?raw';
import searchAndFilter from './templates/search-and-filter.tsx?raw';
import signInForm from './templates/sign-in-form.tsx?raw';

export type PlaygroundTemplate = {
	/** Label in the Templates menu. */
	name: string;
	source: string;
};

/** The named templates, in menu order. */
export const templates: ReadonlyArray<PlaygroundTemplate> = [
	{ name: 'Sign-in form', source: signInForm },
	{ name: 'Profile settings', source: profileSettings },
	{ name: 'Search and filter', source: searchAndFilter },
	{ name: 'Notification settings', source: notificationSettings },
];

/** The smallest runnable component, for someone who wants none of the templates. */
export const scratchStarter: PlaygroundTemplate = {
	name: 'Start from scratch',
	source: scratchStarterSource,
};

const pristineSources = new Set([...templates, scratchStarter].map(({ source }) => source));

/** Whether code is the unedited source of a template or the scratch starter. */
export function isPristineSource(code: string): boolean {
	return pristineSources.has(code);
}
