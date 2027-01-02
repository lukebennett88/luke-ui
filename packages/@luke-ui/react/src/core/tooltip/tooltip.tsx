import { useInsertionEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
	FocusEvent,
	FocusEventHandler,
	JSX,
	KeyboardEvent,
	KeyboardEventHandler,
	PointerEvent,
	PointerEventHandler,
	ReactNode,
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

interface TriggerNameProps {
	'aria-label'?: string | undefined;
	'aria-labelledby'?: string | undefined;
}

/**
 * Returns the control's own `ref` and handlers with their own types, so TypeScript rejects one that is
 * for another element, as it does without a tooltip. Each overload also returns the naming props that
 * it requires, so TypeScript accepts them as the name of an `IconButton`. The last overload requires
 * none, so it takes a whole props object that may have no name.
 */
type GetTriggerProps = (() => TooltipTriggerProps<undefined>) &
	GetNamedTriggerProps<'aria-label' | 'aria-labelledby'> &
	GetNamedTriggerProps<'aria-label'> &
	GetNamedTriggerProps<'aria-labelledby'> &
	GetNamedTriggerProps<never>;

type GetNamedTriggerProps<Name extends keyof TriggerNameProps> = <
	NameValue extends string | undefined,
	TriggerRef = undefined,
	OnBlur extends FocusEventHandler = FocusEventHandler,
	OnFocus extends FocusEventHandler = FocusEventHandler,
	OnKeyDown extends KeyboardEventHandler = KeyboardEventHandler,
	OnPointerDown extends PointerEventHandler = PointerEventHandler,
	OnPointerEnter extends PointerEventHandler = PointerEventHandler,
	OnPointerLeave extends PointerEventHandler = PointerEventHandler,
>(
	ownProps?: Record<Name, NameValue> &
		TriggerNameProps &
		TooltipTriggerProps<
			TriggerRef,
			OnBlur,
			OnFocus,
			OnKeyDown,
			OnPointerDown,
			OnPointerEnter,
			OnPointerLeave
		>,
) => Record<Name, NameValue> &
	TooltipTriggerProps<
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
	const bubbleRef = useRef<TooltipTriggerProps>(null);
	const [openId, setOpenId] = useState<string>();

	// TypeScript cannot tell that each of the control's own handlers still runs under its own name.
	const getTriggerProps = ((
		ownProps: TooltipTriggerProps & TriggerNameProps = {},
	): TooltipTriggerProps => {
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
				if (isUnavailable(event.currentTarget)) return;
				triggerRef.current = event.currentTarget;
				bubbleRef.current?.onPointerEnter?.(event);
			},
			onPointerLeave(event) {
				ownProps.onPointerLeave?.(event);
				bubbleRef.current?.onPointerLeave?.(event);
			},
		};
	}) as GetTriggerProps;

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

interface TooltipBubbleProps {
	content: string;
	onOpenIdChange: (openId: string | undefined) => void;
	placement: RacTooltipProps['placement'];
	ref: RefObject<TooltipTriggerProps | null>;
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

	// An insertion effect runs before `autoFocus` and every layout effect, so a trigger that takes focus
	// as it mounts finds these handlers. `useImperativeHandle` sets them too late. On an update, React
	// runs the cleanup directly before the next setup, so no event finds the ref empty.
	useInsertionEffect(() => {
		ref.current = triggerProps;
		return () => {
			ref.current = null;
		};
	});

	useLayoutEffect(() => {
		onOpenIdChange(openId);
		return () => onOpenIdChange(undefined);
	}, [onOpenIdChange, openId]);

	// Nothing else closes the tooltip when its trigger becomes unavailable. That can happen without
	// rendering this component, and a change to any ancestor can cause it, so this observes the
	// document.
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
	}, [state, triggerRef]);

	return (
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
