import type { JSX, ReactNode } from 'react';
import { use } from 'react';
import { ButtonContext as RacButtonContext } from 'react-aria-components/Button';

/**
 * Disables every `Button` with `slot="close"` while `isPending` is true. React Aria's dialog
 * provides the close slot on `ButtonContext`, so this keeps the slots the dialog provides and adds
 * `isDisabled` to the close slot. A button's own `isDisabled` wins over the slot, as in React Aria.
 * The dialog's `close` render prop is unaffected, so the caller can still close the dialog itself.
 *
 * Render it whether or not the dialog is pending, so toggling `isPending` does not remount its
 * children.
 */
export function PendingCloseSlot({
	children,
	isPending,
}: {
	children: ReactNode;
	isPending: boolean;
}): JSX.Element {
	const buttonContext = use(RacButtonContext);
	const slots = buttonContext != null && 'slots' in buttonContext ? buttonContext.slots : undefined;
	const closeSlot = slots?.close;
	const value =
		isPending && slots != null && closeSlot != null
			? { slots: { ...slots, close: { ...closeSlot, isDisabled: true } } }
			: buttonContext;

	return <RacButtonContext value={value}>{children}</RacButtonContext>;
}
