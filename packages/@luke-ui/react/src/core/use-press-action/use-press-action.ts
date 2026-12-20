import { useEffect, useRef, useState, useTransition } from 'react';
import type { ButtonProps as RacButtonProps } from 'react-aria-components/Button';
import { useSpinDoctor } from 'spin-doctor';

/** Delay before a spinner appears, so a fast operation never shows one. */
const SPINNER_DELAY = 300;

/**
 * Shortest time a spinner stays once it appears, so an operation that ends just after the delay
 * does not flash it. The spinner hides at the later of the end of the operation and its appearance
 * plus this time. The button stops being pending when the operation ends, and only the spinner
 * stays.
 */
const SPINNER_MIN_DURATION = 500;

type OnPress = NonNullable<RacButtonProps['onPress']>;

/**
 * The spinner of a button that mounts pending: held for the minimum, then shown until pending ends,
 * then handed to the delayed spinner for good.
 */
type MountSpinner = 'minimum' | 'untilIdle' | 'off';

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
	/** Whether the pending spinner should be visible. It can stay after `isPendingState` ends. */
	showSpinner: boolean;
}

/**
 * Shared Action/pending plumbing for `Button` and `IconButton`.
 *
 * Runs `pressAction` as a React Action via `useTransition`, fires once while pending, and times the
 * spinner so it never flashes.
 */
export function usePressAction(options: UsePressActionOptions): UsePressActionResult {
	const { isPending = false, onPress, pressAction } = options;
	const [isActionPending, startTransition] = useTransition();
	// Same-tick guard: `useTransition().isPending` updates on the next render.
	const isStartingActionRef = useRef(false);

	const isPendingState = isPending || isActionPending;
	// A button that mounts pending shows its spinner at once, because its pending state did not start
	// with a press. The spinner holds for the minimum, then stays until pending ends. Meanwhile the
	// delayed spinner stays off, so the delay passing does not restart the minimum.
	const [mountSpinner, setMountSpinner] = useState<MountSpinner>(isPending ? 'minimum' : 'off');
	useEffect(() => {
		if (mountSpinner !== 'minimum') return;
		const timer = setTimeout(() => setMountSpinner('untilIdle'), SPINNER_MIN_DURATION);
		return () => clearTimeout(timer);
	}, [mountSpinner]);
	if (mountSpinner === 'untilIdle' && !isPendingState) setMountSpinner('off');
	const isMountSpinnerShown = mountSpinner !== 'off';

	const showDelayedSpinner = useSpinDoctor(isPendingState && !isMountSpinnerShown, {
		delay: SPINNER_DELAY,
		minDuration: SPINNER_MIN_DURATION,
	});
	const showSpinner = isMountSpinnerShown || showDelayedSpinner;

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
