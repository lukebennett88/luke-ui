import { useState, useSyncExternalStore } from 'react';

/**
 * Returns `value`, but holds the last value while a pointer is pressed anywhere in the document and
 * returns the new one once the press has produced its click.
 *
 * A field message that appears or disappears moves everything below it. Pressing a control below
 * the field blurs the field first, and a blur commits validation, so without the hold the control
 * moves between pointer down and up and the click lands on something else, or on nothing. Holding
 * the message for the length of the press keeps the control under the pointer, and the message
 * updates as soon as the click has been dispatched.
 */
export function useHeldWhilePressed<T>(value: T): T {
	const isPressed = useSyncExternalStore(subscribe, getIsPressed, getServerIsPressed);
	// The store re-renders this component when a press starts, before the press blurs anything, so
	// the value captured then is the one from before the press.
	const [held, setHeld] = useState<{ value: T } | null>(null);

	if (isPressed && held === null) setHeld({ value });
	if (!isPressed && held !== null) setHeld(null);

	return isPressed && held !== null ? held.value : value;
}

const listeners = new Set<() => void>();
const pressedPointers = new Set<number>();
let isPressed = false;
let releaseTimer: ReturnType<typeof setTimeout> | undefined;

function subscribe(listener: () => void) {
	if (listeners.size === 0) addDocumentListeners();
	listeners.add(listener);

	return () => {
		listeners.delete(listener);
		if (listeners.size === 0) removeDocumentListeners();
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

function addDocumentListeners() {
	document.addEventListener('pointerdown', handlePointerDown, true);
	document.addEventListener('pointerup', handlePointerEnd, true);
	document.addEventListener('pointercancel', handlePointerEnd, true);
	// A press that ends outside the window, or while the page is hidden, may never report `pointerup`.
	window.addEventListener('blur', releaseAll);
}

function removeDocumentListeners() {
	document.removeEventListener('pointerdown', handlePointerDown, true);
	document.removeEventListener('pointerup', handlePointerEnd, true);
	document.removeEventListener('pointercancel', handlePointerEnd, true);
	window.removeEventListener('blur', releaseAll);
	releaseAll();
}
