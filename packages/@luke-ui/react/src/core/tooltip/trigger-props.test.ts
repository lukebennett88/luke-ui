import type { ComponentProps, FocusEvent, KeyboardEvent, Ref } from 'react';
import { assertType, test } from 'vite-plus/test';
import type { ButtonProps } from '../../exports/button.js';
import type { IconButtonProps } from '../../exports/icon-button.js';
import type { LinkProps } from '../../exports/link.js';
import type { TooltipProps } from '../../exports/tooltip.js';

const buttonRef: Ref<HTMLButtonElement> = { current: null };
const anchorRef: Ref<HTMLAnchorElement> = { current: null };
const buttonProps: ComponentProps<'button'> = { type: 'button' };
function onButtonFocus(_event: FocusEvent<HTMLButtonElement>) {}
function onButtonKeyDown(_event: KeyboardEvent<HTMLButtonElement>) {}
function onInputFocus(_event: FocusEvent<HTMLInputElement>) {}
function onInputKeyDown(_event: KeyboardEvent<HTMLInputElement>) {}
/** Only the control's own prop type has `continuePropagation`. */
const onIconButtonKeyDown: IconButtonProps['onKeyDown'] = (event) => event.continuePropagation();

test('getTriggerProps fits Luke UI and native triggers, with their own handlers, ref, and name', () => {
	assertType<TooltipProps>({
		content: 'Copy to clipboard',
		children({ getTriggerProps }) {
			assertType<ButtonProps>(getTriggerProps());
			assertType<IconButtonProps>({
				'aria-label': 'Copy',
				icon: 'copy',
				...getTriggerProps({
					'aria-describedby': 'hint',
					// React Aria types this event's target as any element.
					onFocus: (event) => event.currentTarget.id,
					onKeyDown: onIconButtonKeyDown,
					onPointerEnter: (event) => event.clientX,
					ref: buttonRef,
				}),
			});
			assertType<IconButtonProps>({ icon: 'copy', ...getTriggerProps({ 'aria-label': 'Copy' }) });
			assertType<IconButtonProps>({
				icon: 'copy',
				...getTriggerProps({ 'aria-labelledby': 'name' }),
			});
			assertType<LinkProps>({
				children: 'Copy',
				href: '/',
				...getTriggerProps({ ref: anchorRef }),
			});
			assertType<IconButtonProps['onKeyDown']>(
				getTriggerProps({ onKeyDown: onButtonKeyDown }).onKeyDown,
			);
			assertType<ComponentProps<'button'>>(
				getTriggerProps({
					onFocus: onButtonFocus,
					onKeyDown: onIconButtonKeyDown,
					ref: buttonRef,
				}),
			);
			assertType<ComponentProps<'input'>>(getTriggerProps());
			// A component that wraps a control can pass all of its props.
			assertType<ComponentProps<'button'>>(getTriggerProps(buttonProps));
			assertType<(props: IconButtonProps) => IconButtonProps>((props) => {
				return { ...props, ...getTriggerProps(props) };
			});
			return null;
		},
	});
});

test('getTriggerProps rejects a ref or handler for another element, a missing name, and props it does not combine', () => {
	assertType<TooltipProps>({
		content: 'Copy to clipboard',
		children({ getTriggerProps }) {
			// @ts-expect-error The ref is for a link.
			assertType<ComponentProps<'button'>>(getTriggerProps({ ref: anchorRef }));
			// @ts-expect-error The handler is for an input.
			assertType<ComponentProps<'button'>>(getTriggerProps({ onFocus: onInputFocus }));
			// @ts-expect-error The handler is for an input.
			assertType<ComponentProps<'button'>>(getTriggerProps({ onKeyDown: onInputKeyDown }));
			// @ts-expect-error An icon button needs a name.
			assertType<IconButtonProps>({ icon: 'copy', ...getTriggerProps({ ref: buttonRef }) });
			// @ts-expect-error A string is not a handler.
			getTriggerProps({ onFocus: 'focus' });
			// @ts-expect-error `isDisabled` belongs on the trigger itself.
			getTriggerProps({ isDisabled: true, ref: buttonRef });
			return null;
		},
	});
});
