import { use, useEffect, useRef, useState } from 'react';
import type { CSSProperties, JSX, ReactNode, Ref } from 'react';
import { OverlayTriggerStateContext as RacOverlayTriggerStateContext } from 'react-aria-components/Dialog';
import { Button, ButtonView } from '../button/button.js';
import type { ButtonProps } from '../button/button.js';
import type { DialogOpenStateProps } from '../dialog/open-state-props.js';
import { PendingCloseSlot } from '../dialog/pending-close-slot.js';
import { DialogActions } from '../dialog/primitive/actions.js';
import { DialogContent } from '../dialog/primitive/content.js';
import { DialogHeader } from '../dialog/primitive/header.js';
import { DialogOverlay } from '../dialog/primitive/overlay.js';
import { DialogSurface } from '../dialog/primitive/surface.js';
import { ControlSizeContext } from '../sizing/control-size-context.js';
import { Stack } from '../stack/stack.js';
import type { DistributiveOmit } from '../types/distributive-omit.js';
import type { Prettify } from '../types/prettify.js';
import { usePressAction } from '../use-press-action/use-press-action.js';

interface _AlertDialogProps {
	/**
	 * Label for the button that closes the dialog without confirming. It receives focus when the
	 * dialog opens.
	 * @default 'Cancel'
	 */
	cancelLabel?: string;
	/**
	 * Content between the description and the actions, such as an error message from a failed
	 * confirmation.
	 */
	children?: ReactNode;
	/** Class name for the dialog element. */
	className?: string;
	/**
	 * The operation the confirm button runs as a React Action. The dialog is pending until it
	 * settles, and stays open when it finishes. Call `close` to close the dialog, for example when
	 * the operation succeeds. Catch an error to keep the dialog open for a retry. An uncaught error
	 * reaches the nearest error boundary.
	 *
	 * Each opening runs its own confirmation, so a later opening does not wait for an earlier one.
	 * Once the dialog opens again, `close` from an earlier confirmation does nothing.
	 */
	confirmAction: (renderProps: { close: () => void }) => void | Promise<void>;
	/** Label for the button that confirms, such as "Delete project". */
	confirmLabel: string;
	/**
	 * Tone of the confirm button. Use `neutral` for a confirmation that does not destroy anything.
	 * @default 'danger'
	 */
	confirmTone?: ButtonProps['tone'];
	/** The message the dialog needs a response to. Assistive technology announces it with the title. */
	description: string;
	/** Element id for the dialog element. */
	id?: string;
	/**
	 * Externally owned pending state, such as from a mutation library. Start the mutation in
	 * `confirmAction` and pass its pending state here. The confirm button turns pending
	 * immediately and shows a spinner after a short delay, or at once if it mounts pending. The
	 * spinner then stays for a minimum time.
	 * @default false
	 */
	isPending?: boolean;
	/** Forwarded to the dialog element. */
	ref?: Ref<HTMLElement>;
	/** Inline style for the dialog element. */
	style?: CSSProperties;
	/** The visible heading that names the dialog, such as "Delete project?". */
	title: string;
}

/** Props for `AlertDialog`. */
export type AlertDialogProps = Prettify<_AlertDialogProps & DialogOpenStateProps>;

/**
 * A modal confirmation that needs a response, such as before a destructive action. It renders a
 * title, a description, a cancel button, and a confirm button, with `alertdialog` semantics.
 *
 * Cancel receives focus when the dialog opens. Escape and Cancel close it, and a press outside it
 * does not. While the confirmation is pending, neither Escape nor Cancel closes it. Place it inside
 * a `DialogTrigger` after the trigger `Button`, or control it with `isOpen` and `onOpenChange`.
 */
export function AlertDialog(props: AlertDialogProps): JSX.Element {
	const { isOpen: isOpenProp, onOpenChange: onOpenChangeProp, ...openingProps } = props;
	// A controlled dialog follows its props. Otherwise its `DialogTrigger` owns the open state.
	const triggerState = use(RacOverlayTriggerStateContext);
	const isOpen = isOpenProp ?? triggerState?.isOpen ?? false;
	function onOpenChange(nextIsOpen: boolean) {
		if (onOpenChangeProp) onOpenChangeProp(nextIsOpen);
		else triggerState?.setOpen(nextIsOpen);
	}
	// Each opening remounts `AlertDialogOpening`, which owns the confirmation, so nothing from an
	// earlier opening carries over, even when the dialog reopens during its exit animation.
	const [openings, setOpenings] = useState({ count: 0, isOpen });
	if (openings.isOpen !== isOpen) {
		setOpenings({ count: isOpen ? openings.count + 1 : openings.count, isOpen });
	}

	return (
		<AlertDialogOpening
			{...openingProps}
			isOpen={isOpen}
			key={openings.count}
			onOpenChange={onOpenChange}
		/>
	);
}

type AlertDialogOpeningProps = DistributiveOmit<AlertDialogProps, 'isOpen' | 'onOpenChange'> & {
	isOpen: boolean;
	onOpenChange: (isOpen: boolean) => void;
};

function AlertDialogOpening(props: AlertDialogOpeningProps): JSX.Element {
	const {
		cancelLabel = 'Cancel',
		children,
		confirmAction,
		confirmLabel,
		confirmTone = 'danger',
		description,
		isOpen,
		isPending = false,
		onOpenChange,
		title,
		...contentProps
	} = props;
	// A confirmation can outlive its opening, which unmounts when the dialog opens again. Its `close`
	// then does nothing, so it cannot close the later opening.
	const isMountedRef = useRef(false);
	useEffect(() => {
		isMountedRef.current = true;
		return () => {
			isMountedRef.current = false;
		};
	}, []);
	const confirmState = usePressAction({
		isPending,
		pressAction: () =>
			confirmAction({
				close: () => {
					if (isMountedRef.current) onOpenChange(false);
				},
			}),
	});
	const isPendingState = confirmState.isPendingState;

	return (
		<DialogOverlay
			isDismissable={false}
			isKeyboardDismissDisabled={isPendingState}
			isOpen={isOpen}
			onOpenChange={onOpenChange}
		>
			<DialogSurface>
				<DialogContent {...contentProps} role="alertdialog">
					<ControlSizeContext value="medium">
						<PendingCloseSlot isPending={isPendingState}>
							<Stack gap="space.24">
								<DialogHeader description={description} title={title} />
								{children}
								<DialogActions>
									{/* An alert dialog focuses its least destructive response on open, so a stray
										Enter cancels rather than confirms. */}
									<Button
										// oxlint-disable-next-line jsx-a11y/no-autofocus
										autoFocus
										prominence="low"
										slot="close"
									>
										{cancelLabel}
									</Button>
									<ButtonView pressState={confirmState} prominence="high" tone={confirmTone}>
										{confirmLabel}
									</ButtonView>
								</DialogActions>
							</Stack>
						</PendingCloseSlot>
					</ControlSizeContext>
				</DialogContent>
			</DialogSurface>
		</DialogOverlay>
	);
}
