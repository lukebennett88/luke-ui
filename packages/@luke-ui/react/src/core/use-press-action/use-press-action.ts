import { useRef, useState, useTransition } from 'react';
import type { ButtonProps as RacButtonProps } from 'react-aria-components/Button';
import { useSpinDoctor } from 'spin-doctor';

/**
 * Delay before a spinner appears, so a fast operation never flashes one. A button that mounts with
 * explicit `isPending` shows its spinner at once, because its pending state did not start with a
 * press.
 */
const SPINNER_DELAY = 300;

/**
 * Shortest time a spinner stays once it appears, so an operation that ends just after the delay
 * does not flash one. The button stops being pending when the operation ends, and only the spinner
 * stays.
 */
const SPINNER_MIN_DURATION = 500;

type OnPress = NonNullable<RacButtonProps['onPress']>;

export type PressAction = () => void | Promise<void>;

export interface UsePressActionOptions {
	/** Externally owned pending state. */
	isPending?: boolean;
	/** Press handler. Runs before `pressAction` when both are set. */
	onPress?: OnPress;
	/** Button-owned operation run as a React Action. */
	pressAction?: PressAction;
}

export interface UsePressActionResult {
	/** Resolved pending state from external `isPending` or an in-flight Action. */
	isPendingState: boolean;
	/** Composed press handler that runs `onPress` then starts `pressAction`. */
	onPress: OnPress;
	/**
	 * Whether the pending spinner should be visible. It appears after a short delay and, once shown,
	 * stays for a minimum time, which can outlast `isPendingState`.
	 */
	showSpinner: boolean;
}

/**
 * Shared Action/pending plumbing for `Button` and `IconButton`.
 *
 * Runs `pressAction` as a React Action via `useTransition`, fires once while pending, and times the
 * spinner so it never flashes: it appears after a delay and then stays for a minimum time.
 */
export function usePressAction(options: UsePressActionOptions): UsePressActionResult {
	const { isPending = false, onPress, pressAction } = options;
	const [isActionPending, startTransition] = useTransition();
	// Same-tick guard: `useTransition().isPending` updates on the next render.
	const isStartingActionRef = useRef(false);

	const isPendingState = isPending || isActionPending;
	const [isPendingSinceMount, setIsPendingSinceMount] = useState(isPending);
	if (isPendingSinceMount && !isPending) setIsPendingSinceMount(false);

	const showDelayedSpinner = useSpinDoctor(isPendingState, {
		delay: SPINNER_DELAY,
		minDuration: SPINNER_MIN_DURATION,
		showDuringHydration: false,
	});
	const showSpinner = isPendingSinceMount || showDelayedSpinner;

	function handlePress(...args: Parameters<OnPress>) {
		onPress?.(...args);

		if (!pressAction || isPendingState || isStartingActionRef.current) return;

		isStartingActionRef.current = true;
		startTransition(async () => {
			try {
				await pressAction();
			} finally {
				isStartingActionRef.current = false;
			}
		});
	}

	return {
		isPendingState,
		onPress: handlePress,
		showSpinner,
	};
}
