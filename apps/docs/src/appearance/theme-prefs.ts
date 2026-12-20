import { themeClassName as paperThemeClassName } from '@luke-ui/theme-paper';
import { themeClassName as tactileThemeClassName } from '@luke-ui/theme-tactile';
import {
	applyThemePrefs,
	COLOR_MODE_STORAGE_KEY,
	parseThemePrefs,
	THEME_IDENTITY_STORAGE_KEY,
} from './theme-prefs-shared.js';
import type { ColorModePreference, ThemeIdentity, ThemePrefs } from './theme-prefs-shared.js';

type ColorMode = 'light' | 'dark';

export interface ThemePrefsSnapshot extends ThemePrefs {
	/** `colorModePreference`, with `system` resolved from `prefers-color-scheme`. */
	resolvedColorMode: ColorMode;
}

/** Reads the stored prefs. Returns the same object until the prefs or system colour mode change. */
export function getThemePrefsSnapshot(): ThemePrefsSnapshot {
	const prefs = previewPrefs ?? readStoredThemePrefs();
	const resolvedColorMode = resolveColorMode(prefs.colorModePreference);
	if (
		snapshot.colorModePreference !== prefs.colorModePreference ||
		snapshot.themeIdentity !== prefs.themeIdentity ||
		snapshot.resolvedColorMode !== resolvedColorMode
	) {
		snapshot = { ...prefs, resolvedColorMode };
	}
	return snapshot;
}

/** The prefs a static render uses. The head script applies the stored prefs before paint. */
export function getServerThemePrefsSnapshot(): ThemePrefsSnapshot {
	return SERVER_SNAPSHOT;
}

/** Stores a pref change and applies it to `<html>`. A failed write keeps the stored prefs. */
export function writeThemePrefs(update: Partial<ThemePrefs>) {
	try {
		if (update.themeIdentity) {
			localStorage.setItem(THEME_IDENTITY_STORAGE_KEY, update.themeIdentity);
		}
		if (update.colorModePreference) {
			localStorage.setItem(COLOR_MODE_STORAGE_KEY, update.colorModePreference);
		}
	} catch {
		// Storage can be unavailable, for example in some private windows.
	}
	emitChange({ shouldAnimate: true });
}

/**
 * Applies prefs to this document without storing them, overriding the stored prefs. The playground
 * preview mirrors its parent page this way.
 */
export function previewThemePrefs(prefs: ThemePrefs) {
	previewPrefs = prefs;
	emitChange();
}

/** Follows pref changes from this tab, other tabs, and the system colour mode. */
export function subscribeToThemePrefs(listener: () => void) {
	if (listeners.size === 0) {
		window.addEventListener('storage', handleStorage);
		darkColorSchemeQuery = window.matchMedia(DARK_COLOR_SCHEME_QUERY);
		darkColorSchemeQuery.addEventListener('change', handleSystemColorModeChange);
	}
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
		if (listeners.size > 0) return;
		window.removeEventListener('storage', handleStorage);
		darkColorSchemeQuery?.removeEventListener('change', handleSystemColorModeChange);
		darkColorSchemeQuery = null;
	};
}

const DARK_COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)';

const SERVER_SNAPSHOT: ThemePrefsSnapshot = {
	colorModePreference: 'system',
	resolvedColorMode: 'light',
	themeIdentity: 'tactile',
};

const listeners = new Set<() => void>();
let previewPrefs: ThemePrefs | null = null;
let snapshot = SERVER_SNAPSHOT;
/** The `MediaQueryList` holding the `change` listener while subscriptions are active. */
let darkColorSchemeQuery: MediaQueryList | null = null;

function readStoredThemePrefs(): ThemePrefs {
	try {
		return parseThemePrefs(
			localStorage.getItem(THEME_IDENTITY_STORAGE_KEY),
			localStorage.getItem(COLOR_MODE_STORAGE_KEY),
		);
	} catch {
		return parseThemePrefs(null, null);
	}
}

function resolveColorMode(colorModePreference: ColorModePreference): ColorMode {
	if (colorModePreference !== 'system') return colorModePreference;
	return window.matchMedia(DARK_COLOR_SCHEME_QUERY).matches ? 'dark' : 'light';
}

interface EmitOptions {
	/** Cross-fades a colour mode change. Other callers, such as a preview, cut straight to it. */
	shouldAnimate?: boolean;
}

function emitChange({ shouldAnimate = false }: EmitOptions = {}) {
	const root = document.documentElement;
	const prefs = latestPrefs();
	const identityClassNames = getThemeIdentityClassNames();
	const isNewIdentity = !root.classList.contains(identityClassNames[prefs.themeIdentity]);
	const isNewColorMode = resolveColorMode(prefs.colorModePreference) !== currentColorMode(root);
	// Changing the theme is a clean cut. Its tokens change together, and a fade would show both.
	if (isNewIdentity) {
		// A colour fade still running would blend the old theme into the new one.
		activeFade?.skipTransition();
		pauseTransitions(root);
		applyLatestPrefs(root);
		return;
	}
	// A fade that has not applied its change yet will apply this one too, so it needs no cut.
	if ((isNewColorMode || activeFade) && shouldAnimate && canCrossFade()) {
		crossFade(root);
		return;
	}
	if (isNewColorMode) pauseTransitions(root);
	applyLatestPrefs(root);
}

function latestPrefs(): ThemePrefs {
	return previewPrefs ?? readStoredThemePrefs();
}

/** Reads the prefs when it runs, so a fade that starts late applies the newest choice. */
function applyLatestPrefs(root: HTMLElement) {
	applyThemePrefs(root, latestPrefs(), getThemeIdentityClassNames());
	for (const listener of listeners) listener();
}

/** The colour mode `<html>` shows now: its `light` or `dark` class, which the head script sets. */
function currentColorMode(root: HTMLElement): ColorMode {
	return root.classList.contains('dark') ? 'dark' : 'light';
}

function canCrossFade() {
	return (
		typeof document.startViewTransition === 'function' && document.visibilityState === 'visible'
	);
}

/** The fade that is running or waiting to apply its change. */
let activeFade: ViewTransition | null = null;

/**
 * Fades the page from the old colour mode to the new one as a single image pair, so no element
 * tweens its colours on its own. A second change starts a new transition, which finishes the one
 * running. A browser without view transitions takes the cut in `emitChange`.
 */
function crossFade(root: HTMLElement) {
	const transition = document.startViewTransition(() => {
		// The old and new pages are the two images, so the elements underneath stay still.
		root.dataset.themeSwitching = '';
		applyLatestPrefs(root);
	});
	activeFade = transition;
	// A skipped transition rejects its promises, but its callback has run.
	transition.ready.catch(() => {});
	void transition.finished
		.catch(() => {})
		.finally(() => {
			if (activeFade === transition) activeFade = null;
			requestAnimationFrame(() => releaseThemeSwitching(root));
		});
}

/**
 * Stops transitions while a theme switch renders. Style changes become transitions at the next
 * style recalculation, so the attribute stays until the frame after the one that painted the new
 * theme.
 */
function pauseTransitions(root: HTMLElement) {
	pendingPauses += 1;
	root.dataset.themeSwitching = '';
	requestAnimationFrame(() => {
		requestAnimationFrame(() => {
			pendingPauses -= 1;
			releaseThemeSwitching(root);
		});
	});
}

/** Pauses whose frames have not passed yet. */
let pendingPauses = 0;

/** Lets transitions run again once no fade and no pause still needs them stopped. */
function releaseThemeSwitching(root: HTMLElement) {
	if (activeFade || pendingPauses > 0) return;
	delete root.dataset.themeSwitching;
}

function handleSystemColorModeChange() {
	emitChange({ shouldAnimate: true });
}

function handleStorage(event: StorageEvent) {
	if (
		event.key === null ||
		event.key === THEME_IDENTITY_STORAGE_KEY ||
		event.key === COLOR_MODE_STORAGE_KEY
	) {
		emitChange();
	}
}

function getThemeIdentityClassNames(): Record<ThemeIdentity, string> {
	return { paper: paperThemeClassName, tactile: tactileThemeClassName };
}
