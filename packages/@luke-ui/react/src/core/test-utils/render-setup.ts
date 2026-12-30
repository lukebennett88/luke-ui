// Built components require the built stylesheet's class names and layer order.
import '@luke-ui/react/stylesheet.css';
import { afterEach, beforeEach } from 'vite-plus/test';
import { installFixtureThemes } from './fixture-themes.js';
import { loadFixtureFonts } from './load-fixture-fonts.js';
import { DESKTOP_SCREEN_WIDTH, mockScreenWidth } from './mock-screen-width.js';
import { cleanupMountedRenders } from './render-mount-state.js';
import { parkPointer } from './visual.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

installFixtureThemes();

beforeEach(async () => {
	mockScreenWidth(DESKTOP_SCREEN_WIDTH);
	// Load the theme font files before mount so the first paint uses real metrics, not a fallback.
	await loadFixtureFonts();
});

afterEach(async () => {
	const wasScrolled = window.scrollY > 0;
	cleanupMountedRenders();
	// Unmounting a tall scene clamps the page scroll, and the browser reports it a frame later. React
	// Aria closes popovers on page scroll, so let the event pass before the next test opens one.
	if (wasScrolled) await nextFrames();
	await parkPointer();
});

/** Scroll events fire just before a frame's callbacks, so the second frame is past them. */
function nextFrames(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
	});
}
