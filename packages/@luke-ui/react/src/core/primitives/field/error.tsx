import { assignInlineVars } from '@vanilla-extract/dynamic';
import { use, useRef } from 'react';
import type { JSX } from 'react';
import { FieldErrorContext, FieldError as RacFieldError } from 'react-aria-components/FieldError';
import type { FieldErrorProps as RacFieldErrorProps } from 'react-aria-components/FieldError';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { cx } from '../../../shared/utils/utils.js';
import { lockupRecipe } from '../../lockup/recipe.css.js';
import type { DistributiveOmit } from '../../types/distributive-omit.js';
import type { Prettify } from '../../types/prettify.js';
import {
	fieldRecipe,
	heldBlockSizeVar,
	heldFieldErrorSpaceStyle,
	hiddenFieldErrorStyle,
} from './recipe.css.js';
import { useHeldBlockSize } from './use-held-block-size.js';

/** Props for `FieldError`. */
export type FieldErrorProps = Prettify<
	DistributiveOmit<RacFieldErrorProps, 'elementType' | 'render'>
>;

/**
 * Block validation content for a field, shown with a leading error icon while the field is invalid.
 *
 * Supports inline messages and structured content such as lists. The icon is centred on the first
 * line, and wrapped lines align with the message rather than the icon.
 *
 * While a pointer is held down, the message keeps the block size it had when the press began.
 * Pressing a control below the field blurs the field and can change its message, and a change in
 * size would move the control out from under the pointer. The Validation guide describes what
 * someone sees when a message appears, changes, or clears during a press, and when it holds.
 */
export function FieldError(props: FieldErrorProps): JSX.Element | null {
	const { body, rail, root } = lockupRecipe();
	const { icon, message } = fieldRecipe({ tone: 'error' });
	const ref = useRef<HTMLDivElement>(null);
	const heldBlockSize = useHeldBlockSize(ref);
	const validation = use(FieldErrorContext);
	const heldSpace =
		heldBlockSize != null && heldBlockSize > 0
			? assignInlineVars({ [heldBlockSizeVar]: `${heldBlockSize}px` })
			: null;

	// The message cleared during the press. Its space stays, empty, until the press ends. The
	// spacer keeps the message's classes and style, so margins and placement still count.
	if (heldSpace && validation && !validation.isInvalid) {
		const className =
			typeof props.className === 'function'
				? props.className({ ...validation, defaultClassName: undefined })
				: props.className;
		const style =
			typeof props.style === 'function'
				? props.style({ ...validation, defaultStyle: {} })
				: props.style;

		return (
			<div
				aria-hidden="true"
				className={cx(message({ className: root({ className }) }), heldFieldErrorSpaceStyle)}
				style={{ ...style, ...heldSpace }}
			/>
		);
	}

	return (
		<RacFieldError
			{...props}
			ref={ref}
			elementType="div"
			// The message is the Lockup root. Its children are one `body` element, not a flex item
			// per child, so a message with mixed inline content (text, a link, emphasis) flows as one
			// run of text. React Aria also accepts a render function here, and a message with no
			// children falls back to the field's native validation message.
			className={composeRenderProps(props.className, (className) => {
				return cx(
					message({ className: root({ className }) }),
					// A message that arrives during the press describes its field at once, but takes no
					// space. One that changes keeps the old message's space and clips to it.
					heldBlockSize === 0 && hiddenFieldErrorStyle,
					heldSpace && heldFieldErrorSpaceStyle,
				);
			})}
			style={composeRenderProps(props.style, (style) => {
				return heldSpace ? { ...style, ...heldSpace } : style;
			})}
		>
			{composeRenderProps(props.children, (children, { defaultChildren }) => {
				const content = children ?? defaultChildren;
				if (content == null) return null;

				return (
					<>
						<span aria-hidden="true" className={rail({ className: icon() })} />
						<div className={body()}>{content}</div>
					</>
				);
			})}
		</RacFieldError>
	);
}
