import { useEffect, useState, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';

/**
 * Returns the block size, in pixels, that `ref`'s element had when the current press began, or
 * `null` when no press is held. A press lasts while a pointer is down anywhere in the document, and
 * ends once it has produced its click. An element that was not rendered, or a component that mounts
 * during the press, holds `0`.
 *
 * A field message that appears or disappears moves everything below it. Pressing a control below
 * the field blurs the field first, and a blur commits validation. Without the hold, the control
 * moves between pointer down and up, and the click lands on something else or on nothing.
 */
export function useHeldBlockSize(ref: RefObject<HTMLElement | null>): number | null {
	const isPressHeld = useSyncExternalStore(subscribe, getIsPressed, getServerIsPressed);
	const [pressStartBlockSize, setPressStartBlockSize] = useState<number | null>(null);

	useEffect(() => {
		// Measure in the `pointerdown` listener, which runs before the press blurs anything.
		return subscribe(() => {
			if (isPressed) setPressStartBlockSize(ref.current?.getBoundingClientRect().height ?? 0);
		});
	}, [ref]);

	if (!isPressHeld) return null;
	return pressStartBlockSize ?? 0;
}

const listeners = new Set<() => void>();
const pressedPointers = new Set<number>();
let isPressed = false;
let isListening = false;
let releaseTimer: ReturnType<typeof setTimeout> | undefined;

function subscribe(listener: () => void) {
	addDocumentListeners();
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
	};
}

function getIsPressed() {
	return isPressed;
}

function getServerIsPressed() {
	return false;
}

function setIsPressed(nextIsPressed: boolean) {
	if (isPressed === nextIsPressed) return;
	isPressed = nextIsPressed;
	for (const listener of listeners) listener();
}

function handlePointerDown(event: PointerEvent) {
	clearTimeout(releaseTimer);
	pressedPointers.add(event.pointerId);
	setIsPressed(true);
}

function handlePointerEnd(event: PointerEvent) {
	pressedPointers.delete(event.pointerId);
	if (pressedPointers.size > 0) return;
	// The click follows `pointerup` in the same task, so release on the next one.
	releaseTimer = setTimeout(releaseAll);
}

function releaseAll() {
	clearTimeout(releaseTimer);
	pressedPointers.clear();
	setIsPressed(false);
}

/**
 * The listeners stay once added, so a press is still known to a field that mounts while it lasts,
 * even if every other field unmounted in the meantime.
 */
function addDocumentListeners() {
	if (isListening) return;
	isListening = true;
	document.addEventListener('pointerdown', handlePointerDown, true);
	document.addEventListener('pointerup', handlePointerEnd, true);
	document.addEventListener('pointercancel', handlePointerEnd, true);
	// A press that ends outside the window, or while the page is hidden, may never report `pointerup`.
	window.addEventListener('blur', releaseAll);
}
