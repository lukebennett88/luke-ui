import { use } from 'react';
import type { JSX, ReactNode } from 'react';
import { FieldErrorContext, FieldError as RacFieldError } from 'react-aria-components/FieldError';
import type {
	FieldErrorProps as RacFieldErrorProps,
	ValidationResult,
} from 'react-aria-components/FieldError';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { cx } from '../../../shared/utils/utils.js';
import { lockupRecipe } from '../../lockup/recipe.css.js';
import type { DistributiveOmit } from '../../types/distributive-omit.js';
import type { Prettify } from '../../types/prettify.js';
import {
	fieldRecipe,
	heldFieldErrorStyle,
	replacedFieldErrorBodyStyle,
	replacingFieldErrorStyle,
	reservedFieldErrorStyle,
} from './recipe.css.js';
import { useHeldWhilePressed } from './use-held-while-pressed.js';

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
 * While a pointer is held down, the message keeps the space it had when the press began. Pressing
 * a control below the field blurs the field and can change its message, and a change in size would
 * move the control out from under the pointer. The Validation guide describes what someone sees
 * when a message appears, changes, or clears during a press.
 */
export function FieldError(props: FieldErrorProps): JSX.Element {
	const { body, rail, root } = lockupRecipe();
	const { icon, message } = fieldRecipe({ tone: 'error' });
	const live = { children: props.children, validation: use(FieldErrorContext) };
	const held = useHeldWhilePressed(live);
	const isHeldShown = held.validation?.isInvalid === true;
	const isHeldBack = !isHeldShown && held !== live && live.validation?.isInvalid === true;
	// A message that changes during the press shows its new text at once, over a hidden copy of the
	// held message that keeps its space.
	const heldContent =
		isHeldShown && live.validation?.isInvalid === true ? messageContent(held) : null;
	const reserved = heldContent !== messageContent(live) ? heldContent : null;
	const shown = isHeldShown && reserved == null ? held : live;

	return (
		<FieldErrorContext value={shown.validation}>
			<RacFieldError
				{...props}
				elementType="div"
				// The message is the Lockup root. Its children are one `body` element, not a flex item
				// per child, so a message with mixed inline content (text, a link, emphasis) flows as one
				// run of text. React Aria also accepts a render function here, and a message with no
				// children falls back to the field's native validation message.
				className={composeRenderProps(props.className, (className) => {
					return cx(message({ className: root({ className }) }), isHeldBack && heldFieldErrorStyle);
				})}
			>
				{composeRenderProps(shown.children, (children, { defaultChildren }) => {
					const content = children ?? defaultChildren;
					if (content == null) return null;

					return (
						<>
							<span aria-hidden="true" className={rail({ className: icon() })} />
							{reserved == null ? (
								<div className={body()}>{content}</div>
							) : (
								<div className={body({ className: replacedFieldErrorBodyStyle })}>
									<div aria-hidden="true" className={reservedFieldErrorStyle}>
										{reserved}
									</div>
									<div className={replacingFieldErrorStyle}>{content}</div>
								</div>
							)}
						</>
					);
				})}
			</RacFieldError>
		</FieldErrorContext>
	);
}

/** The content React Aria would render for a message: its children, or the native message. */
function messageContent(message: {
	children: FieldErrorProps['children'];
	validation: ValidationResult | null;
}): ReactNode {
	const { children, validation } = message;
	if (validation == null) return null;
	const { validationErrors } = validation;
	const defaultChildren = validationErrors.length === 0 ? undefined : validationErrors.join(' ');
	const content =
		typeof children === 'function' ? children({ ...validation, defaultChildren }) : children;
	return content ?? defaultChildren ?? null;
}
