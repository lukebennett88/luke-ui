import { chain } from '@react-aria/utils';
import { useEffect, useRef } from 'react';
import type {
	FocusEvent,
	FocusEventHandler,
	JSX,
	KeyboardEvent,
	KeyboardEventHandler,
	PointerEvent,
	PointerEventHandler,
	ReactNode,
} from 'react';
import { Tooltip as RacTooltip, TooltipTriggerStateContext } from 'react-aria-components/Tooltip';
import type { TooltipProps as RacTooltipProps } from 'react-aria-components/Tooltip';
import { useTooltipTrigger } from 'react-aria/useTooltipTrigger';
import { useTooltipTriggerState } from 'react-stately/useTooltipTriggerState';
import type { Prettify } from '../types/prettify.js';
import { tooltip } from './styles.css.js';

const OPEN_DELAY_MS = 600;

type TriggerElement = Element & HTMLOrSVGElement;

interface TooltipTriggerProps {
	'aria-describedby': string | undefined;
	onBlur: FocusEventHandler;
	onFocus: FocusEventHandler;
	onKeyDown: KeyboardEventHandler;
	onPointerDown: PointerEventHandler;
	onPointerEnter: PointerEventHandler;
	onPointerLeave: PointerEventHandler;
}

type GetTriggerProps = <TriggerRef = undefined>(
	ownProps?: Partial<TooltipTriggerProps> & { ref?: TriggerRef },
) => TooltipTriggerProps & { ref?: TriggerRef };

interface _TooltipProps {
	/**
	 * Renders the control that the tooltip describes, with `getTriggerProps()` spread onto it. Pass the
	 * control's own `ref`, `aria-describedby`, and focus, key, and pointer handlers to
	 * `getTriggerProps`.
	 */
	children: (renderProps: {
		/**
		 * Combines the control's own `ref`, `aria-describedby`, `onBlur`, `onFocus`, `onKeyDown`,
		 * `onPointerDown`, `onPointerEnter`, and `onPointerLeave` with the tooltip's. It keeps the `ref`,
		 * puts your description first, and runs your handlers as well as its own. A prop written after
		 * the spread replaces the tooltip's.
		 *
		 * A React Aria control stops a key event once it has an `onKeyDown`, with or without a tooltip.
		 * Call `event.continuePropagation()` in yours to let Tab and parent shortcuts work.
		 */
		getTriggerProps: GetTriggerProps;
	}) => ReactNode;
	/** The text in the tooltip. It describes the control and does not name it. */
	content: string;
	/**
	 * Where the tooltip sits beside the control. It moves to the opposite side when there is no room.
	 * @default 'top'
	 */
	placement?: RacTooltipProps['placement'];
}

export type TooltipProps = Prettify<_TooltipProps>;

/**
 * A short text description that appears beside a control on hover and keyboard focus. It renders no
 * element around the control.
 */
export function Tooltip(props: TooltipProps): JSX.Element {
	const { children, content, placement = 'top' } = props;
	const state = useTooltipTriggerState({ delay: OPEN_DELAY_MS });
	const triggerRef = useRef<TriggerElement>(null);
	const { tooltipProps, triggerProps } = useTooltipTrigger({}, state, triggerRef);

	// Nothing else closes the tooltip when its trigger becomes disabled under the pointer, or when a
	// React Aria link becomes disabled, which replaces its element.
	useEffect(() => {
		const trigger = triggerRef.current;
		if (!state.isOpen || !trigger) return;

		const closeIfUnavailable = () => {
			if (!trigger.isConnected || isDisabled(trigger)) state.close(true);
		};
		const observer = new MutationObserver(closeIfUnavailable);
		observer.observe(trigger, { attributeFilter: ['data-disabled', 'disabled'] });
		closeIfUnavailable();
		return () => observer.disconnect();
	}, [state]);

	const getTriggerProps: GetTriggerProps = (ownProps = {}) => ({
		...ownProps,
		'aria-describedby': joinIds(ownProps['aria-describedby'], triggerProps['aria-describedby']),
		onBlur: chain(ownProps.onBlur, triggerProps.onBlur),
		onFocus(event: FocusEvent<TriggerElement>) {
			ownProps.onFocus?.(event);
			triggerRef.current = event.currentTarget;
			triggerProps.onFocus?.(event);
		},
		onKeyDown(event: KeyboardEvent<TriggerElement> & { continuePropagation?: () => void }) {
			triggerProps.onKeyDown?.(event);
			if (ownProps.onKeyDown) ownProps.onKeyDown(event);
			// React Aria stops a key event that reaches an `onKeyDown`, which traps Tab in a modal dialog.
			else event.continuePropagation?.();
		},
		onPointerDown: chain(ownProps.onPointerDown, triggerProps.onPointerDown),
		onPointerEnter(event: PointerEvent<TriggerElement>) {
			ownProps.onPointerEnter?.(event);
			if (isDisabled(event.currentTarget)) return;
			triggerRef.current = event.currentTarget;
			triggerProps.onPointerEnter?.(event);
		},
		onPointerLeave: chain(ownProps.onPointerLeave, triggerProps.onPointerLeave),
	});

	return (
		<>
			{children({ getTriggerProps })}
			<TooltipTriggerStateContext value={state}>
				<RacTooltip
					{...tooltipProps}
					className={tooltip}
					offset={8}
					placement={placement}
					triggerRef={triggerRef}
				>
					{content}
				</RacTooltip>
			</TooltipTriggerStateContext>
		</>
	);
}

function joinIds(...ids: Array<string | undefined>): string | undefined {
	return ids.filter(Boolean).join(' ') || undefined;
}

/** A pending button is `aria-disabled` too, but it stays focusable and keeps its tooltip. */
function isDisabled(element: Element): boolean {
	return element.matches(':disabled, [data-disabled]');
}
