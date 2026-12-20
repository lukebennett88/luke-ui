import type { ComponentProps, ComponentType, CSSProperties, ReactNode } from 'react';
import { expect } from 'vite-plus/test';
import { cdp, page, userEvent } from 'vite-plus/test/context';
import type { Locator } from 'vite-plus/test/context';
import { setEmulatedMediaFeature } from './emulate-media.js';
import { peekEmulatedMediaFeatures } from './emulated-media.js';
import { loadFixtureFonts } from './load-fixture-fonts.js';
import { DESKTOP_SCREEN_WIDTH } from './mock-screen-width.js';
import type { VisualAppearance } from './render.js';
import { formatVisualCaptureName, formatVisualViewport } from './visual-capture-id.js';

const VISUAL_CAPTURE_ID_PATTERN = /^[a-z0-9-]+\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

const VISUAL_VIEWPORT_WIDTH = DESKTOP_SCREEN_WIDTH;
const VISUAL_VIEWPORT_HEIGHT = 800;

/** Coordinates outside the viewport so `:hover` / React Aria `data-hovered` cannot stick. */
function parkedPointerCoordinates() {
	return { x: -50, y: -50 };
}

/** Park the pointer outside the viewport so a prior test's cursor cannot leave hover state. */
export async function parkPointer() {
	const { x, y } = parkedPointerCoordinates();
	await cdp().send('Input.dispatchMouseEvent', {
		button: 'none',
		buttons: 0,
		modifiers: 0,
		type: 'mouseMoved',
		x,
		y,
	});
}

/**
 * Hold the primary button down over the centre of `element`, so it shows its pressed state. Returns
 * the point pressed, so `releasePointer` can end the press there.
 */
export async function pressPointer(element: Element): Promise<PointerPoint> {
	const bounds = element.getBoundingClientRect();
	const point = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
	await cdp().send('Input.dispatchMouseEvent', {
		type: 'mousePressed',
		button: 'left',
		buttons: 1,
		clickCount: 1,
		...point,
	});
	return point;
}

/**
 * Release the pointer. By default it releases outside the viewport, so the press ends without
 * activating anything. Pass the point `pressPointer` returned to complete a click there.
 */
export async function releasePointer(point: PointerPoint = parkedPointerCoordinates()) {
	await cdp().send('Input.dispatchMouseEvent', {
		type: 'mouseReleased',
		button: 'left',
		buttons: 0,
		clickCount: 1,
		...point,
	});
}

interface PointerPoint {
	x: number;
	y: number;
}

type InlinePropertySnapshot = {
	property: string;
	/** Whether the property was present on the element's inline style before the lock. */
	present: boolean;
	value: string;
	priority: '' | 'important';
};

type InlineStyleLock = {
	element: HTMLElement;
	properties: Array<InlinePropertySnapshot>;
};

function animationTarget(animation: Animation): Element | null {
	const effect = animation.effect;
	return effect && 'target' in effect ? (effect.target as Element | null) : null;
}

/**
 * Whether `animation` follows a scroll or view timeline instead of the document clock. Its progress
 * is the scroll position, so a capture must leave it alone: `finish()` jumps it to the end of its
 * scroll range, and a zero `animation-duration` collapses its range to the end state.
 */
function isScrollDriven(animation: Animation): boolean {
	return animation.timeline !== null && !(animation.timeline instanceof DocumentTimeline);
}

function readInlineProperty(element: HTMLElement, property: string): InlinePropertySnapshot {
	const value = element.style.getPropertyValue(property);
	const priority = element.style.getPropertyPriority(property) === 'important' ? 'important' : '';
	// Shorthands such as `transition` expand to longhands in the declaration list, so they may
	// not appear in `style.item()`. A non-empty value or important priority still means present.
	const present = value !== '' || priority === 'important';
	return {
		property,
		present,
		value: present ? value : '',
		priority,
	};
}

/** Record the original inline state once, then override for the freeze. */
function lockInlineProperty(
	element: HTMLElement,
	property: string,
	value: string,
	recorded: Map<string, InlinePropertySnapshot>,
) {
	if (!recorded.has(property)) {
		recorded.set(property, readInlineProperty(element, property));
	}
	element.style.setProperty(property, value, 'important');
}

/**
 * Jump running CSS transitions and animations to their end values.
 *
 * Applying `prefers-reduced-motion: reduce` or `transition: none` mid-flight cancels the
 * transition and leaves interpolated values (for example a semi-transparent
 * `text-decoration-color`) frozen in place. Finish first, then freeze.
 *
 * Exit animations are paused instead of finished so finishing them cannot unmount an
 * overlay before the screenshot. Only animations that were running when paused are returned
 * for resume — already-paused exit animations stay paused after restore.
 *
 * Scroll-driven animations are skipped. They already show the current scroll position.
 */
function finishInFlightMotion(root: Document | Element = document): Array<Animation> {
	const pausedByFreeze: Array<Animation> = [];
	if (typeof root.getAnimations !== 'function') return pausedByFreeze;

	for (const animation of root.getAnimations({ subtree: true })) {
		if (isScrollDriven(animation)) continue;
		const target = animationTarget(animation);
		if (target instanceof Element && target.closest('[data-exiting]')) {
			if (animation.playState !== 'running') continue;
			try {
				animation.pause();
				pausedByFreeze.push(animation);
			} catch {
				// Ignore animations that cannot be paused.
			}
			continue;
		}
		try {
			animation.finish();
		} catch {
			// Already finished or not finishable (e.g. infinite iterations).
		}
	}
	return pausedByFreeze;
}

/**
 * Luke UI recipes set `transition: none` and retarget opacity/translate under
 * `prefers-reduced-motion: reduce`. That cancels paused CSSTransitions React Aria already
 * snapped for `useExitAnimation`, which unmounts the overlay before the screenshot.
 *
 * Lock each exiting element's transition and CSSTransition end values so reduced-motion and
 * freeze styles cannot cancel those animations. Original inline values are restored after.
 */
function lockExitingCssTransitions(root: Document | Element = document): Array<InlineStyleLock> {
	const locks: Array<InlineStyleLock> = [];
	if (typeof root.getAnimations !== 'function') return locks;

	const byElement = new Map<HTMLElement, Array<Animation>>();
	for (const animation of root.getAnimations({ subtree: true })) {
		if (!(animation instanceof CSSTransition)) continue;
		const target = animationTarget(animation);
		if (!(target instanceof HTMLElement) || !target.closest('[data-exiting]')) continue;
		const existing = byElement.get(target);
		if (existing) existing.push(animation);
		else byElement.set(target, [animation]);
	}

	for (const [element, animations] of byElement) {
		const recorded = new Map<string, InlinePropertySnapshot>();
		lockInlineProperty(element, 'transition', getComputedStyle(element).transition, recorded);

		for (const animation of animations) {
			const effect = animation.effect;
			if (!(effect instanceof KeyframeEffect)) continue;
			const end = effect.getKeyframes().at(-1);
			if (!end) continue;
			for (const [property, value] of Object.entries(end)) {
				if (
					property === 'offset' ||
					property === 'easing' ||
					property === 'composite' ||
					property === 'computedOffset' ||
					(typeof value !== 'string' && typeof value !== 'number')
				) {
					continue;
				}
				lockInlineProperty(element, property, String(value), recorded);
			}
		}
		locks.push({ element, properties: [...recorded.values()] });
	}
	return locks;
}

/**
 * Keep the timing of scroll-driven animations, such as ScrollFade's edge fades, out of the freeze
 * style. Its `animation-duration: 0s` would put each animation in its after phase at any scroll
 * position. An inline `!important` declaration outranks the stylesheet one.
 */
function lockScrollDrivenAnimationTiming(
	root: Document | Element = document,
): Array<InlineStyleLock> {
	const locks: Array<InlineStyleLock> = [];
	if (typeof root.getAnimations !== 'function') return locks;

	const elements = new Set<HTMLElement>();
	for (const animation of root.getAnimations({ subtree: true })) {
		if (!isScrollDriven(animation)) continue;
		const target = animationTarget(animation);
		if (target instanceof HTMLElement) elements.add(target);
	}

	for (const element of elements) {
		const recorded = new Map<string, InlinePropertySnapshot>();
		const computed = getComputedStyle(element);
		for (const property of ['animation-delay', 'animation-duration']) {
			lockInlineProperty(element, property, computed.getPropertyValue(property), recorded);
		}
		locks.push({ element, properties: [...recorded.values()] });
	}
	return locks;
}

function clearInlineStyleLocks(locks: Array<InlineStyleLock>) {
	for (const { element, properties } of locks) {
		for (const snapshot of properties) {
			if (snapshot.present) {
				element.style.setProperty(snapshot.property, snapshot.value, snapshot.priority);
			} else {
				element.style.removeProperty(snapshot.property);
			}
		}
	}
}

function waitAnimationFrames(frames = 2): Promise<void> {
	return new Promise((resolve) => {
		const step = (remaining: number) => {
			if (remaining <= 0) {
				resolve();
				return;
			}
			requestAnimationFrame(() => step(remaining - 1));
		};
		step(frames);
	});
}

// Reduced motion prevents entering overlays from capturing at opacity 0.
async function freezeMotionForCapture(): Promise<() => Promise<void>> {
	// Mount-time transitions (Link underline colour, control chrome) often start a frame after
	// paint. Wait, finish them, then freeze so reduced-motion cannot cancel mid-flight.
	await waitAnimationFrames();
	const pausedByFreeze: Array<Animation> = [];
	const collectPausedByFreeze = (batch: Array<Animation>) => {
		for (const animation of batch) {
			if (!pausedByFreeze.includes(animation)) pausedByFreeze.push(animation);
		}
	};

	let inlineStyleLocks: Array<InlineStyleLock> = [];
	let previousReducedMotion: string | undefined;
	let reducedMotionChanged = false;
	let freezeMotion: HTMLStyleElement | undefined;

	const restore = async () => {
		freezeMotion?.remove();
		freezeMotion = undefined;
		if (reducedMotionChanged) {
			await setEmulatedMediaFeature('prefers-reduced-motion', previousReducedMotion);
			reducedMotionChanged = false;
		}
		clearInlineStyleLocks(inlineStyleLocks);
		inlineStyleLocks = [];
		for (const animation of pausedByFreeze) {
			try {
				if (animation.playState === 'paused') animation.play();
			} catch {
				// Animation may have finished or been removed while frozen.
			}
		}
	};

	try {
		collectPausedByFreeze(finishInFlightMotion());
		// Lock before reduced-motion: recipes' `transition: none` would cancel paused CSS exits.
		inlineStyleLocks = [...lockExitingCssTransitions(), ...lockScrollDrivenAnimationTiming()];

		previousReducedMotion = peekEmulatedMediaFeatures()['prefers-reduced-motion'];
		// Mark before await so a CDP failure after the merge still restores.
		reducedMotionChanged = true;
		await setEmulatedMediaFeature('prefers-reduced-motion', 'reduce');

		freezeMotion = document.createElement('style');
		freezeMotion.id = 'luke-ui-capture-freeze-motion';
		freezeMotion.textContent = `
*, *::before, *::after {
	animation-delay: 0s !important;
	animation-duration: 0s !important;
	transition-delay: 0s !important;
	transition-duration: 0s !important;
	caret-color: transparent !important;
	/* Forced colours override caret-color with a system colour, so hiding it is not enough. Stop the
	   blink so the caret is always drawn, or never, instead of depending on the capture's phase. */
	caret-animation: manual !important;
	/* Pin decoration colour so a cancelled text-decoration-color transition cannot hide underlines. */
	text-decoration-color: currentColor !important;
}
/* Keep paused [data-exiting] CSSTransitions alive for React Aria's exit wait. */
[data-exiting], [data-exiting] *, [data-exiting]::before, [data-exiting]::after {
	animation-delay: unset !important;
	animation-duration: unset !important;
	transition-delay: unset !important;
	transition-duration: unset !important;
}
/* Pin entering overlays only. Pinning exiting opacity/translate cancels paused CSS exits. */
[data-entering] {
	opacity: 1 !important;
	translate: none !important;
}
`;
		document.head.append(freezeMotion);
		await waitAnimationFrames();
		collectPausedByFreeze(finishInFlightMotion());
		return restore;
	} catch (error) {
		// captureVisual only restores when this resolves; clean up partial freeze state here.
		await restore();
		throw error;
	}
}

export async function captureVisual(locator: Locator, id: string) {
	if (!VISUAL_CAPTURE_ID_PATTERN.test(id)) {
		throw new Error(`Visual capture IDs must use a component namespace: ${id}`);
	}

	// Resolve before async viewport/motion work so scrollHeight uses a live element reference.
	const element = locator.element();

	const originalViewportWidth = window.innerWidth;
	const originalViewportHeight = window.innerHeight;
	// Skip a no-op viewport resize: React Aria closes popovers on document scroll, and some
	// viewport implementations reset scroll even when the size is unchanged.
	if (
		originalViewportWidth !== VISUAL_VIEWPORT_WIDTH ||
		originalViewportHeight !== VISUAL_VIEWPORT_HEIGHT
	) {
		await page.viewport(VISUAL_VIEWPORT_WIDTH, VISUAL_VIEWPORT_HEIGHT);
	}
	let restoreMotion: (() => Promise<void>) | undefined;
	let isTall = false;
	try {
		// Browser setup already loaded the fixture fonts before mount. Await again so a capture still
		// waits if setup was skipped.
		await loadFixtureFonts();
		if (document.fonts?.status !== 'loaded') {
			await document.fonts.ready;
		}
		restoreMotion = await freezeMotionForCapture();

		const viewportWidth = window.innerWidth;
		const viewportHeight = window.innerHeight;
		const viewport = formatVisualViewport(viewportWidth, viewportHeight);
		const fullHeight = element.scrollHeight;
		isTall = fullHeight > viewportHeight;

		if (isTall) {
			// Resize the test iframe as well as the page or the added height stays blank.
			await cdp().send('Emulation.setDeviceMetricsOverride', {
				deviceScaleFactor: window.devicePixelRatio,
				height: fullHeight,
				mobile: false,
				width: viewportWidth,
			});
			await page.viewport(viewportWidth, fullHeight);
		}

		// Re-bind from the resolved element after freeze. Body captures use text-derived locators
		// that live regions can invalidate while motion is frozen.
		await expect
			.element(page.elementLocator(element))
			.toMatchScreenshot(formatVisualCaptureName(id, viewport));
	} finally {
		// Nested finally so a throw during tall-scene restore cannot skip motion restore (or leave
		// the pointer parked incorrectly).
		try {
			if (isTall) {
				await page.viewport(VISUAL_VIEWPORT_WIDTH, VISUAL_VIEWPORT_HEIGHT);
				await cdp().send('Emulation.clearDeviceMetricsOverride');
			}
		} finally {
			try {
				if (restoreMotion !== undefined) await restoreMotion();
			} finally {
				if (
					window.innerWidth !== originalViewportWidth ||
					window.innerHeight !== originalViewportHeight
				) {
					await page.viewport(originalViewportWidth, originalViewportHeight);
				}
				// Park outside the viewport so the next capture does not inherit an accidental hover
				// (text Links toggle their underline under `:hover` / `data-hovered`).
				await parkPointer();
			}
		}
	}
}

export async function captureVisualAppearance(
	locator: Locator,
	id: string,
	appearance: VisualAppearance,
) {
	await captureVisual(locator, `${id}-${appearance.theme}-${appearance.mode}`);
}

export { emulateForcedColors, emulatePointer } from './emulate-media.js';

export type PropOptions<
	Component extends ComponentType<any>,
	Prop extends keyof ComponentProps<Component>,
> = NonNullable<ComponentProps<Component>[Prop]>;

export function variantValuesFor<
	Component extends ComponentType<any>,
	Prop extends keyof ComponentProps<Component>,
>() {
	return <const T extends ReadonlyArray<PropOptions<Component, Prop>>>(values: T): T => values;
}

const SCENE_GAP = '1rem';
const SCENE_PADDING = '1rem';

export function Stack({
	children,
	align,
	width = '24rem',
}: {
	children: ReactNode;
	align?: CSSProperties['alignItems'];
	width?: string;
}) {
	return (
		<div
			style={{
				alignItems: align,
				display: 'flex',
				flexDirection: 'column',
				gap: SCENE_GAP,
				padding: SCENE_PADDING,
				width,
			}}
		>
			{children}
		</div>
	);
}

export function Grid({ children, columns }: { children: ReactNode; columns: number }) {
	return (
		<div
			style={{
				alignItems: 'center',
				display: 'grid',
				gap: SCENE_GAP,
				gridTemplateColumns: `repeat(${columns}, max-content)`,
				padding: SCENE_PADDING,
				width: 'max-content',
			}}
		>
			{children}
		</div>
	);
}

export async function focusViaKeyboard(target: Locator) {
	await userEvent.tab();
	await expect.element(target).toHaveFocus();
}
