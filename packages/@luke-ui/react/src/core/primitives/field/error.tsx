import { use } from 'react';
import type { JSX } from 'react';
import { FieldErrorContext, FieldError as RacFieldError } from 'react-aria-components/FieldError';
import type { FieldErrorProps as RacFieldErrorProps } from 'react-aria-components/FieldError';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { cx } from '../../../shared/utils/utils.js';
import { lockupRecipe } from '../../lockup/recipe.css.js';
import type { DistributiveOmit } from '../../types/distributive-omit.js';
import type { Prettify } from '../../types/prettify.js';
import { fieldRecipe, heldFieldErrorStyle } from './recipe.css.js';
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
 * The message never moves the layout while a pointer is pressed. Pressing a control below the
 * field blurs the field, and the blur can change its validity, so a message that appeared or
 * disappeared then would move the control out from under the pointer and lose the click. A message
 * shown when the press began stays until the press ends. A message that arrives during the press
 * renders straight away, so the control is described by it, but takes no space until the press
 * ends.
 */
export function FieldError(props: FieldErrorProps): JSX.Element {
	const { body, rail, root } = lockupRecipe();
	const { icon, message } = fieldRecipe({ tone: 'error' });
	const live = { children: props.children, validation: use(FieldErrorContext) };
	const held = useHeldWhilePressed(live);
	const isHeldShown = held.validation?.isInvalid === true;
	const shown = isHeldShown ? held : live;
	const isHeldBack = !isHeldShown && held !== live && live.validation?.isInvalid === true;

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
							<div className={body()}>{content}</div>
						</>
					);
				})}
			</RacFieldError>
		</FieldErrorContext>
	);
}
