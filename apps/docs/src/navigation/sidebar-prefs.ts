import {
	applySidebarCollapsed,
	parseIsSidebarCollapsed,
	SIDEBAR_MOTION_ATTRIBUTE,
	SIDEBAR_MOTION_EASING,
	SIDEBAR_MOTION_MS,
	SIDEBAR_STORAGE_KEY,
} from './sidebar-prefs-shared.js';

let panelAnimation: Animation | undefined;
let motionTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Reads whether the docs sidebar is collapsed from `<html>`, where the head script applied the
 * stored pref before paint. Reading the applied state keeps the toggle working when storage fails.
 */
export function getIsSidebarCollapsedSnapshot() {
	return document.documentElement.dataset.docsSidebar === 'collapsed';
}

/** A static render always shows the sidebar. The head script hides it before paint when stored. */
export function getServerIsSidebarCollapsedSnapshot() {
	return false;
}

/** Stores the pref and applies it to `<html>`. A failed write still applies it to this page. */
export function writeIsSidebarCollapsed(isCollapsed: boolean, animate: boolean) {
	try {
		localStorage.setItem(SIDEBAR_STORAGE_KEY, isCollapsed ? 'collapsed' : 'expanded');
	} catch {
		// Storage can be unavailable, for example in some private windows.
	}
	const root = document.documentElement;
	const shouldAnimate = animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const panel = shouldAnimate ? document.querySelector<HTMLElement>('[data-docs-panel]') : null;
	const article = panel?.querySelector('main') ?? panel;
	const before = article?.getBoundingClientRect().x;

	panelAnimation?.cancel();
	clearTimeout(motionTimer);
	root.toggleAttribute(SIDEBAR_MOTION_ATTRIBUTE, panel !== null);
	applySidebarCollapsed(root, isCollapsed);

	if (panel && article && before !== undefined) {
		// Read the painted position first so a reversal continues from where the article is.
		const delta = before - article.getBoundingClientRect().x;
		panelAnimation = panel.animate([{ translate: `${delta}px 0` }, { translate: 'none' }], {
			duration: SIDEBAR_MOTION_MS,
			easing: SIDEBAR_MOTION_EASING,
		});
		panelAnimation.onfinish = () => {
			panelAnimation = undefined;
		};
		motionTimer = setTimeout(() => {
			root.removeAttribute(SIDEBAR_MOTION_ATTRIBUTE);
		}, SIDEBAR_MOTION_MS + 40);
	}
	emitChange();
}

/** Follows pref changes from this tab and other tabs. */
export function subscribeToSidebarPref(listener: () => void) {
	if (listeners.size === 0) window.addEventListener('storage', handleStorage);
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
		if (listeners.size === 0) window.removeEventListener('storage', handleStorage);
	};
}

const listeners = new Set<() => void>();

function emitChange() {
	for (const listener of listeners) listener();
}

function handleStorage(event: StorageEvent) {
	if (event.key !== null && event.key !== SIDEBAR_STORAGE_KEY) return;
	applySidebarCollapsed(document.documentElement, readStoredIsSidebarCollapsed());
	emitChange();
}

function readStoredIsSidebarCollapsed() {
	try {
		return parseIsSidebarCollapsed(localStorage.getItem(SIDEBAR_STORAGE_KEY));
	} catch {
		return false;
	}
}
