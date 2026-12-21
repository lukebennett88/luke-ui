import type { CSSProperties, JSX, ReactNode, Ref } from 'react';
import { HeadingContext as RacHeadingContext } from 'react-aria-components/Heading';
import { useSlottedContext } from 'react-aria-components/slots';
import { cx } from '../../shared/utils/utils.js';
import { ScrollFade } from '../scroll-fade/scroll-fade.js';
import { ControlSizeContext } from '../sizing/control-size-context.js';
import { Stack } from '../stack/stack.js';
import type { Prettify } from '../types/prettify.js';
import type { DialogOpenStateProps } from './open-state-props.js';
import { PendingCloseSlot } from './pending-close-slot.js';
import { DialogActions } from './primitive/actions.js';
import { DialogContent } from './primitive/content.js';
import { DialogHeader } from './primitive/header.js';
import { DialogOverlay } from './primitive/overlay.js';
import type { DialogOverlayProps } from './primitive/overlay.js';
import {
	dialogLayout,
	dialogLayoutActions,
	dialogLayoutBody,
	dialogLayoutHeader,
} from './primitive/styles.css.js';
import { DialogSurface } from './primitive/surface.js';

type DialogRenderProps = { close: () => void };

interface _DialogProps {
	/**
	 * The dialog's buttons, with the primary action last. They stay in view below the body while it
	 * scrolls. Close the dialog with a `Button` that has `slot="close"`. To submit a `Form` in the
	 * body, give the `Form` an `id` and pass it to the submit `Button`'s `form`. To close the dialog
	 * after an async action finishes, use `isOpen` or the `close` function that `children` receives.
	 */
	actions?: ReactNode;
	/**
	 * The dialog's body, such as a form. It scrolls between the header and the actions when it is
	 * taller than the space left for it. Pass a function to receive `close`, for example to close the
	 * dialog after an async action finishes.
	 */
	children: ReactNode | ((renderProps: DialogRenderProps) => ReactNode);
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
 * A modal dialog with a title, an optional description, caller-owned content, and actions. Place it
 * inside a `DialogTrigger` after the trigger `Button`, or control it with `isOpen` and
 * `onOpenChange`. The caller owns any form and its validation, actions, errors, and when to close.
 *
 * The header and actions stay in view. When the content is taller than the space between them, it
 * scrolls in a `ScrollFade` that fades the edges while more content is available.
 *
 * Focus moves into the dialog when it opens and returns to the previously focused element when it
 * closes. Controls inside it use the `medium` size rather than a surrounding `Form`'s
 * `controlSize`. `id`, `className`, `style`, and `ref` target the dialog element.
 */
export function Dialog(props: DialogProps): JSX.Element {
	const {
		actions,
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
				<DialogContent {...contentProps} className={cx(dialogLayout, contentProps.className)}>
					{(renderProps) => (
						<ControlSizeContext value="medium">
							<PendingCloseSlot isPending={isPending}>
								<div className={dialogLayoutHeader}>
									<DialogHeader
										description={description}
										showCloseButton={showCloseButton}
										title={title}
									/>
								</div>
								<DialogBody title={title}>
									{typeof children === 'function' ? children(renderProps) : children}
								</DialogBody>
								{actions == null ? null : (
									<div className={dialogLayoutActions}>
										<DialogActions>{actions}</DialogActions>
									</div>
								)}
							</PendingCloseSlot>
						</ControlSizeContext>
					)}
				</DialogContent>
			</DialogSurface>
		</DialogOverlay>
	);
}

/** The scrolling body, named by the dialog's title while it overflows and takes focus. */
function DialogBody({ children, title }: { children: ReactNode; title: string }): JSX.Element {
	const titleId = useSlottedContext(RacHeadingContext, 'title')?.id;
	const name = titleId ? { 'aria-labelledby': titleId } : { 'aria-label': title };

	return (
		<ScrollFade {...name} axis="block" className={dialogLayoutBody}>
			<Stack gap="space.16">{children}</Stack>
		</ScrollFade>
	);
}
