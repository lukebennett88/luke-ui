import type { CSSProperties, JSX, ReactNode, Ref } from 'react';
import { ControlSizeContext } from '../sizing/control-size-context.js';
import { Stack } from '../stack/stack.js';
import type { Prettify } from '../types/prettify.js';
import type { DialogOpenStateProps } from './open-state-props.js';
import { PendingCloseSlot } from './pending-close-slot.js';
import { DialogContent } from './primitive/content.js';
import { DialogHeader } from './primitive/header.js';
import { DialogOverlay } from './primitive/overlay.js';
import type { DialogOverlayProps } from './primitive/overlay.js';
import { DialogSurface } from './primitive/surface.js';

interface _DialogProps {
	/**
	 * The dialog's body, such as a form and its `DialogActions`. Close the dialog with a `Button`
	 * that has `slot="close"`. Pass a function to receive `close`, for example to close the dialog
	 * after an async action finishes.
	 */
	children: ReactNode | ((renderProps: { close: () => void }) => ReactNode);
	/** Class name for the dialog element. */
	className?: string;
	/**
	 * A short sentence below the title that describes the dialog to assistive technology. Put longer
	 * or structured content, such as several paragraphs or a list, in `children`, where it is not
	 * announced as the description.
	 */
	description?: string;
	/** Element id for the dialog element. */
	id?: string;
	/**
	 * Whether pressing outside the dialog closes it.
	 * @default false
	 */
	isDismissable?: DialogOverlayProps['isDismissable'];
	/**
	 * Whether an action in the dialog is in progress. While pending, Escape, a press outside the
	 * dialog, the close button, and each `Button` with `slot="close"` that does not set its own
	 * `isDisabled` stop closing the dialog. The `close` render prop and `isOpen` still close it.
	 * @default false
	 */
	isPending?: boolean;
	/** Forwarded to the dialog element. */
	ref?: Ref<HTMLElement>;
	/**
	 * Whether to show a close button at the inline end of the title.
	 * @default false
	 */
	showCloseButton?: boolean;
	/** Inline style for the dialog element. */
	style?: CSSProperties;
	/** The visible heading that names the dialog. */
	title: string;
}

/** Props for `Dialog`. */
export type DialogProps = Prettify<_DialogProps & DialogOpenStateProps>;

/**
 * A modal dialog with a title, an optional description, and caller-owned content. Place it inside a
 * `DialogTrigger` after the trigger `Button`, or control it with `isOpen` and `onOpenChange`. The
 * caller owns any form and its validation, actions, errors, and when to close.
 *
 * Focus moves into the dialog when it opens and returns to the previously focused element when it
 * closes. Controls inside it use the `medium` size rather than a surrounding `Form`'s
 * `controlSize`. `id`, `className`, `style`, and `ref` target the dialog element.
 */
export function Dialog(props: DialogProps): JSX.Element {
	const {
		children,
		description,
		isDismissable = false,
		isOpen,
		isPending = false,
		onOpenChange,
		showCloseButton = false,
		title,
		...contentProps
	} = props;

	return (
		<DialogOverlay
			isDismissable={isDismissable && !isPending}
			isKeyboardDismissDisabled={isPending}
			isOpen={isOpen}
			onOpenChange={onOpenChange}
		>
			<DialogSurface>
				<DialogContent {...contentProps}>
					{(renderProps) => (
						<ControlSizeContext value="medium">
							<PendingCloseSlot isPending={isPending}>
								<Stack gap="space.40">
									<DialogHeader
										description={description}
										showCloseButton={showCloseButton}
										title={title}
									/>
									<Stack gap="space.16">
										{typeof children === 'function' ? children(renderProps) : children}
									</Stack>
								</Stack>
							</PendingCloseSlot>
						</ControlSizeContext>
					)}
				</DialogContent>
			</DialogSurface>
		</DialogOverlay>
	);
}
