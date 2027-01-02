import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type {
	FocusEvent,
	FocusEventHandler,
	JSX,
	KeyboardEvent,
	KeyboardEventHandler,
	PointerEvent,
	PointerEventHandler,
	ReactNode,
	Ref,
	RefObject,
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
	'aria-describedby'?: string | undefined;
	onBlur?: FocusEventHandler;
	onFocus?: FocusEventHandler;
	onKeyDown?: KeyboardEventHandler;
	onPointerDown?: PointerEventHandler;
	onPointerEnter?: PointerEventHandler;
	onPointerLeave?: PointerEventHandler;
}

interface TriggerNameProps {
	'aria-label'?: string | undefined;
	'aria-labelledby'?: string | undefined;
}

type GetTriggerProps = <TriggerRef = undefined>(
	ownProps?: TooltipTriggerProps & TriggerNameProps & { ref?: TriggerRef },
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
		 * If you also pass an `aria-label` that is the same as `content`, and no `aria-labelledby`, the
		 * tooltip still shows but does not describe the control.
		 *
		 * A React Aria control stops a key event once it has an `onKeyDown`, with or without a tooltip.
		 * Call `event.continuePropagation()` in yours to let Tab and parent shortcuts work.
		 */
		getTriggerProps: GetTriggerProps;
	}) => ReactNode;
	/**
	 * The text in the tooltip. It describes the control and does not name it. An empty string shows no
	 * tooltip.
	 */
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
	const triggerRef = useRef<TriggerElement>(null);
	const bubbleRef = useRef<TooltipBubbleHandle>(null);
	const [openId, setOpenId] = useState<string>();

	// Nothing else closes the tooltip when its trigger becomes disabled under the pointer, or when a
	// React Aria link becomes disabled, which replaces its element. The check runs here because
	// React Compiler skips `TooltipBubble` when only the trigger changes.
	useEffect(() => {
		if (!openId) return;
		const trigger = triggerRef.current;
		if (trigger && (!trigger.isConnected || isDisabled(trigger))) bubbleRef.current?.close();
	});

	const getTriggerProps: GetTriggerProps = (ownProps = {}) => {
		if (!content) return ownProps;
		const repeatsName = ownProps['aria-label'] === content && !ownProps['aria-labelledby'];
		return {
			...ownProps,
			'aria-describedby': joinIds(ownProps['aria-describedby'], repeatsName ? undefined : openId),
			onBlur(event) {
				ownProps.onBlur?.(event);
				bubbleRef.current?.onBlur?.(event);
			},
			onFocus(event: FocusEvent<TriggerElement>) {
				ownProps.onFocus?.(event);
				triggerRef.current = event.currentTarget;
				bubbleRef.current?.onFocus?.(event);
			},
			onKeyDown(event: KeyboardEvent<TriggerElement> & { continuePropagation?: () => void }) {
				bubbleRef.current?.onKeyDown?.(event);
				if (ownProps.onKeyDown) ownProps.onKeyDown(event);
				// React Aria stops a key event that reaches an `onKeyDown`, which traps Tab in a modal dialog.
				else event.continuePropagation?.();
			},
			onPointerDown(event) {
				ownProps.onPointerDown?.(event);
				bubbleRef.current?.onPointerDown?.(event);
			},
			onPointerEnter(event: PointerEvent<TriggerElement>) {
				ownProps.onPointerEnter?.(event);
				if (isDisabled(event.currentTarget)) return;
				triggerRef.current = event.currentTarget;
				bubbleRef.current?.onPointerEnter?.(event);
			},
			onPointerLeave(event) {
				ownProps.onPointerLeave?.(event);
				bubbleRef.current?.onPointerLeave?.(event);
			},
		};
	};

	return (
		<>
			{children({ getTriggerProps })}
			{content && (
				<TooltipBubble
					content={content}
					onOpenIdChange={setOpenId}
					placement={placement}
					ref={bubbleRef}
					triggerRef={triggerRef}
				/>
			)}
		</>
	);
}

interface TooltipBubbleHandle extends TooltipTriggerProps {
	close: () => void;
}

interface TooltipBubbleProps {
	content: string;
	onOpenIdChange: (openId: string | undefined) => void;
	placement: RacTooltipProps['placement'];
	ref: Ref<TooltipBubbleHandle>;
	triggerRef: RefObject<TriggerElement | null>;
}

/**
 * Runs React Aria's tooltip hooks. Every button renders through `Tooltip`, so they live in a child
 * that mounts only when there is content.
 */
function TooltipBubble(props: TooltipBubbleProps): JSX.Element {
	const { content, onOpenIdChange, placement, ref, triggerRef } = props;
	const state = useTooltipTriggerState({ delay: OPEN_DELAY_MS });
	const { tooltipProps, triggerProps } = useTooltipTrigger({}, state, triggerRef);
	const openId = triggerProps['aria-describedby'];

	useImperativeHandle(ref, () => ({ ...triggerProps, close: () => state.close(true) }));

	useLayoutEffect(() => {
		onOpenIdChange(openId);
		return () => onOpenIdChange(undefined);
	}, [onOpenIdChange, openId]);

	return (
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
	);
}

function joinIds(...ids: Array<string | undefined>): string | undefined {
	return ids.filter(Boolean).join(' ') || undefined;
}

/** A pending button is `aria-disabled` too, but it stays focusable and keeps its tooltip. */
function isDisabled(element: Element): boolean {
	return element.matches(':disabled, [data-disabled]');
}
