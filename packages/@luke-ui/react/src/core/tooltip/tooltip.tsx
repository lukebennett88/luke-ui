import { chain } from '@react-aria/utils';
import { useLayoutEffect, useRef } from 'react';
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

interface TooltipTriggerProps<
	TriggerRef = unknown,
	OnBlur = FocusEventHandler,
	OnFocus = FocusEventHandler,
	OnKeyDown = KeyboardEventHandler,
	OnPointerDown = PointerEventHandler,
	OnPointerEnter = PointerEventHandler,
	OnPointerLeave = PointerEventHandler,
> {
	'aria-describedby'?: string | undefined;
	onBlur?: OnBlur | undefined;
	onFocus?: OnFocus | undefined;
	onKeyDown?: OnKeyDown | undefined;
	onPointerDown?: OnPointerDown | undefined;
	onPointerEnter?: OnPointerEnter | undefined;
	onPointerLeave?: OnPointerLeave | undefined;
	ref?: TriggerRef | undefined;
}

/**
 * Returns the control's own `ref` and handlers with their own types, so TypeScript rejects one that is
 * for another element, as it does without a tooltip.
 */
type GetTriggerProps = <
	TriggerRef = undefined,
	OnBlur extends FocusEventHandler = FocusEventHandler,
	OnFocus extends FocusEventHandler = FocusEventHandler,
	OnKeyDown extends KeyboardEventHandler = KeyboardEventHandler,
	OnPointerDown extends PointerEventHandler = PointerEventHandler,
	OnPointerEnter extends PointerEventHandler = PointerEventHandler,
	OnPointerLeave extends PointerEventHandler = PointerEventHandler,
>(
	ownProps?: TooltipTriggerProps<
		TriggerRef,
		OnBlur,
		OnFocus,
		OnKeyDown,
		OnPointerDown,
		OnPointerEnter,
		OnPointerLeave
	>,
) => TooltipTriggerProps<
	TriggerRef,
	OnBlur,
	OnFocus,
	OnKeyDown,
	OnPointerDown,
	OnPointerEnter,
	OnPointerLeave
>;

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

	// Nothing else closes the tooltip when its trigger becomes unavailable. That can happen without
	// rendering `Tooltip`, and a change to any ancestor can cause it, so this observes the document.
	useLayoutEffect(() => {
		if (!state.isOpen || !triggerRef.current) return;

		function closeIfUnavailable() {
			if (triggerRef.current && isUnavailable(triggerRef.current)) state.close(true);
		}
		closeIfUnavailable();
		const observer = new MutationObserver(closeIfUnavailable);
		observer.observe(triggerRef.current.ownerDocument, {
			attributeFilter: ['disabled', 'data-disabled', 'inert'],
			childList: true,
			subtree: true,
		});
		return () => observer.disconnect();
	}, [state]);

	// TypeScript cannot tell that each of the control's own handlers still runs under its own name.
	const getTriggerProps = ((ownProps: TooltipTriggerProps = {}): TooltipTriggerProps => ({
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
			if (isUnavailable(event.currentTarget)) return;
			triggerRef.current = event.currentTarget;
			triggerProps.onPointerEnter?.(event);
		},
		onPointerLeave: chain(ownProps.onPointerLeave, triggerProps.onPointerLeave),
	})) as GetTriggerProps;

	return (
		<>
			{children({ getTriggerProps })}
			<TooltipTriggerStateContext value={state}>
				{/* A modal dialog makes an element outside it inert, which stops the pointer reaching the
				tooltip, unless the element has React Aria's `data-react-aria-top-layer`. */}
				<RacTooltip
					{...tooltipProps}
					className={tooltip}
					data-react-aria-top-layer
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

/**
 * A disabled control cannot be focused, so it shows no tooltip. One that is only `aria-disabled`, such
 * as a pending button, can be focused and keeps its tooltip. An open modal dialog makes the page
 * behind it `inert`.
 */
function isUnavailable(trigger: Element): boolean {
	return !trigger.isConnected || trigger.matches(':disabled, [data-disabled], [inert], [inert] *');
}
