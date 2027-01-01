import type { ComponentProps, FocusEvent, Ref } from 'react';
import { assertType, test } from 'vite-plus/test';
import type { ButtonProps } from '../../exports/button.js';
import type { IconButtonProps } from '../../exports/icon-button.js';
import type { LinkProps } from '../../exports/link.js';
import type { TooltipProps } from '../../exports/tooltip.js';

const buttonRef: Ref<HTMLButtonElement> = { current: null };
const anchorRef: Ref<HTMLAnchorElement> = { current: null };
function onFocus(_event: FocusEvent<HTMLButtonElement>) {}
/** Only the control's own prop type has `continuePropagation`. */
const onKeyDown: IconButtonProps['onKeyDown'] = (event) => event.continuePropagation();

test('getTriggerProps fits Luke UI and native triggers, with their own handlers and ref', () => {
	assertType<TooltipProps>({
		content: 'Copy to clipboard',
		children({ getTriggerProps }) {
			assertType<ButtonProps>(getTriggerProps());
			assertType<IconButtonProps>({
				'aria-label': 'Copy',
				icon: 'copy',
				...getTriggerProps({
					'aria-describedby': 'hint',
					onFocus,
					onKeyDown,
					onPointerEnter: (event) => event.clientX,
					ref: buttonRef,
				}),
			});
			assertType<LinkProps>({
				children: 'Copy',
				href: '/',
				...getTriggerProps({ ref: anchorRef }),
			});
			assertType<ComponentProps<'button'>>(getTriggerProps({ onFocus, ref: buttonRef }));
			assertType<ComponentProps<'input'>>(getTriggerProps());
			return null;
		},
	});
});

test('getTriggerProps rejects a ref for another element, and props it does not combine', () => {
	assertType<TooltipProps>({
		content: 'Copy to clipboard',
		children({ getTriggerProps }) {
			// @ts-expect-error The ref is for a link.
			assertType<ComponentProps<'button'>>(getTriggerProps({ ref: anchorRef }));
			// @ts-expect-error A string is not a handler.
			getTriggerProps({ onFocus: 'focus' });
			// @ts-expect-error `isDisabled` belongs on the trigger itself.
			getTriggerProps({ isDisabled: true });
			return null;
		},
	});
});
