import { useState, useSyncExternalStore } from 'react';

/**
 * Returns the `value` from when the current press began, held while a pointer is pressed anywhere in
 * the document until the press has produced its click, or `null` when no press is held.
 *
 * A field message that appears or disappears moves everything below it. Pressing a control below
 * the field blurs the field first, and a blur commits validation. Without the hold, the control
 * moves between pointer down and up, and the click lands on something else or on nothing.
 */
export function useHeldWhilePressed<T>(value: T): T | null {
	const isPressed = useSyncExternalStore(subscribe, getIsPressed, getServerIsPressed);
	// The store re-renders this component when a press starts, before the press blurs anything, so
	// the value captured then is the one from before the press.
	const [held, setHeld] = useState<{ value: T } | null>(null);

	if (isPressed && held === null) setHeld({ value });
	if (!isPressed && held !== null) setHeld(null);

	return isPressed && held !== null ? held.value : null;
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
