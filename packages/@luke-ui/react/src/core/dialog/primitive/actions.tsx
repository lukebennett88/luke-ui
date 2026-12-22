import type { JSX, ReactNode } from 'react';
import type { Prettify } from '../../types/prettify.js';
import { dialogActions } from './styles.css.js';

interface _DialogActionsProps {
	/** The dialog's `Button`s, in the order someone should reach them, with the primary action last. */
	children: ReactNode;
}

/** Props for `DialogActions`. */
export type DialogActionsProps = Prettify<_DialogActionsProps>;

/**
 * Lays out a dialog's buttons. On wider screens they sit in a row at the inline end. On narrow
 * screens they stack at full width in the same order, so the visual order matches the focus order.
 * Place it inside a `form` to use a submit `Button`, or give the `Button` the form's `id` as `form`.
 */
export function DialogActions(props: DialogActionsProps): JSX.Element {
	return <div className={dialogActions}>{props.children}</div>;
}
