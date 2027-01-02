import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Dialog, DialogTrigger } from '@luke-ui/react/dialog';
import { IconButton } from '@luke-ui/react/icon-button';
import { Link } from '@luke-ui/react/link';
import { Tooltip } from '@luke-ui/react/tooltip';
import { act, createRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { assert, expect, onTestFinished, test, vi } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/context';
import type { Locator } from 'vite-plus/test/context';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { getDescribedText } from '../test-utils/get-described-text.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { Stack, captureVisualAppearance, focusViaKeyboard } from '../test-utils/visual.js';
import { waitForOverlayEnter } from '../test-utils/wait-for-overlay-enter.js';

const HOVER_DELAY_MS = 600;
const CLOSE_DELAY_MS = 500;

function tooltip() {
	return page.getByRole('tooltip');
}

/**
 * Leaves room for the tooltip on every side of its trigger, and gives Tab a next stop. When focus
 * leaves the page and returns, React Aria cannot tell that the keyboard moved it.
 */
function Scene({ children }: { children: ReactNode }) {
	return (
		<div style={{ padding: '6rem' }}>
			{children}
			<Button>Next</Button>
		</div>
	);
}

function CopyButton(props: { isDisabled?: boolean; isPending?: boolean }) {
	return (
		<Scene>
			<Tooltip content="Copy to clipboard">
				{({ getTriggerProps }) => (
					<Button {...props} {...getTriggerProps()}>
						Copy
					</Button>
				)}
			</Tooltip>
		</Scene>
	);
}

const copyButtons = {
	Tooltip: (
		<Tooltip content="Copy to clipboard">
			{({ getTriggerProps }) => <Button {...getTriggerProps()}>Copy</Button>}
		</Tooltip>
	),
	'the tooltip prop of Button': <Button tooltip="Copy to clipboard">Copy</Button>,
	'the tooltip prop of IconButton': (
		<IconButton aria-label="Copy" icon="copy" tooltip="Copy to clipboard" />
	),
};

/**
 * Puts the hover delay on a fake clock. `userEvent` keeps its own timers. A polling assertion moves
 * this clock on by its interval each time it retries.
 */
function installFakeClock() {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	onTestFinished(() => {
		vi.useRealTimers();
	});
}

async function advance(milliseconds: number) {
	await act(async () => {
		vi.advanceTimersByTime(milliseconds);
	});
}

/** Waits inside `act`, because React Aria sets state again on the first frame after opening. */
async function waitForTooltipEnter() {
	await act(() => waitForOverlayEnter(tooltip().element()));
}

/**
 * Moves the pointer onto `target`. The move before it tells React Aria that the pointer is in use,
 * because it ignores a hover after a key press. `force` allows a disabled target.
 */
async function hover(target: Locator) {
	await act(async () => {
		await userEvent.hover(document.body, { position: { x: 1, y: 1 } });
		await userEvent.hover(target, { force: true });
	});
}

for (const [name, copyButton] of Object.entries(copyButtons)) {
	test(`opens at once on keyboard focus, and after a delay on hover, with ${name}`, async () => {
		installFakeClock();
		render(<Scene>{copyButton}</Scene>);
		const trigger = page.getByRole('button', { name: 'Copy' });

		await act(() => focusViaKeyboard(trigger));
		await waitForTooltipEnter();
		await expect.element(tooltip()).toHaveTextContent('Copy to clipboard');
		expect(getDescribedText(trigger.element())).toBe('Copy to clipboard');
		await act(() => userEvent.tab());
		await act(() => expect.element(tooltip()).not.toBeInTheDocument());

		// React Aria skips the delay for a short time after a tooltip closes.
		await advance(HOVER_DELAY_MS);
		await hover(trigger);
		await advance(HOVER_DELAY_MS - 1);
		expect(tooltip().elements()).toHaveLength(0);
		await advance(1);
		expect(tooltip().elements()).toHaveLength(1);
		await waitForTooltipEnter();
	});
}

const focusSources = ['autoFocus', 'its own layout effect', 'an earlier layout effect'] as const;

function SelfFocusingButton({
	focusedBy,
	...props
}: ComponentProps<'button'> & { focusedBy: (typeof focusSources)[number] }) {
	const ref = useRef<HTMLButtonElement>(null);
	useLayoutEffect(() => {
		if (focusedBy === 'its own layout effect') ref.current?.focus();
	}, [focusedBy]);

	return (
		<button
			{...props}
			// oxlint-disable-next-line jsx-a11y/no-autofocus
			autoFocus={focusedBy === 'autoFocus'}
			ref={ref}
		>
			Copy
		</button>
	);
}

/** Its layout effect runs before the layout effects of anything that renders after it. */
function FocusOnMount({ id }: { id: string }) {
	useLayoutEffect(() => document.getElementById(id)?.focus(), [id]);
	return null;
}

for (const focusedBy of focusSources) {
	test(`opens when a key press mounts a trigger that takes focus from ${focusedBy}`, async () => {
		function Example() {
			const [isShown, setIsShown] = useState(false);
			return (
				<Scene>
					<Button onPress={() => setIsShown(true)}>Show</Button>
					{isShown && (
						<>
							{focusedBy === 'an earlier layout effect' && <FocusOnMount id="copy" />}
							<Tooltip content="Copy to clipboard">
								{({ getTriggerProps }) => (
									<SelfFocusingButton focusedBy={focusedBy} id="copy" {...getTriggerProps()} />
								)}
							</Tooltip>
						</>
					)}
				</Scene>
			);
		}
		render(<Example />);
		await act(() => focusViaKeyboard(page.getByRole('button', { name: 'Show' })));

		await act(() => userEvent.keyboard('{Enter}'));
		const trigger = page.getByRole('button', { name: 'Copy' });
		expect(trigger.element()).toHaveFocus();
		await waitForTooltipEnter();
		await expect.element(tooltip()).toBeVisible();
		expect(getDescribedText(trigger.element())).toBe('Copy to clipboard');
	});
}

for (const place of ['on the page', 'in a dialog'] as const) {
	test(`stays open while the pointer is on the tooltip, ${place}`, async () => {
		installFakeClock();
		render(
			place === 'in a dialog' ? (
				<Dialog isOpen onOpenChange={vi.fn<() => void>()} title="Example dialog">
					<CopyButton />
				</Dialog>
			) : (
				<CopyButton />
			),
		);
		const trigger = page.getByRole('button', { name: 'Copy' });
		await hover(trigger);
		await advance(HOVER_DELAY_MS);
		await waitForTooltipEnter();

		await hover(tooltip());
		expect(tooltip().element().matches(':hover')).toBe(true);
		await advance(CLOSE_DELAY_MS);
		expect(trigger.element()).toHaveAttribute('aria-describedby', tooltip().element().id);

		await hover(page.getByRole('button', { name: 'Next' }));
		await advance(CLOSE_DELAY_MS);
		await act(() => expect.element(tooltip()).not.toBeInTheDocument());
	});
}

test('closes when a dialog opens over the page and the pointer stays on the tooltip', async () => {
	installFakeClock();
	render(
		<>
			<DialogTrigger>
				<Button>Open dialog</Button>
				<Dialog title="Example dialog">Dialog content.</Dialog>
			</DialogTrigger>
			<CopyButton />
		</>,
	);
	await act(() => focusViaKeyboard(page.getByRole('button', { name: 'Open dialog' })));
	await hover(page.getByRole('button', { name: 'Copy' }));
	await advance(HOVER_DELAY_MS);
	await waitForTooltipEnter();
	await hover(tooltip());

	await act(() => userEvent.keyboard('{Enter}'));
	await act(() =>
		expect.element(page.getByRole('dialog', { name: 'Example dialog' })).toBeVisible(),
	);
	await act(() => expect.element(tooltip()).not.toBeInTheDocument());
});

test('keeps the props the trigger already had, and sits beside the trigger', async () => {
	const ref = createRef<HTMLButtonElement>();
	const handlers = {
		onBlur: vi.fn<() => void>(),
		onFocus: vi.fn<() => void>(),
		onKeyDown: vi.fn<() => void>(),
		onPointerDown: vi.fn<() => void>(),
		onPointerEnter: vi.fn<() => void>(),
		onPointerLeave: vi.fn<() => void>(),
	};
	render(
		<Scene>
			<Tooltip content="Copy to clipboard" placement="bottom">
				{({ getTriggerProps }) => (
					<IconButton
						aria-label="Copy"
						icon="copy"
						{...getTriggerProps({ ...handlers, 'aria-describedby': 'hint', ref })}
					/>
				)}
			</Tooltip>
			<p id="hint">Copies the link.</p>
		</Scene>,
	);
	const trigger = page.getByRole('button', { name: 'Copy' });
	expect(ref.current).toBe(trigger.element());

	await act(() => focusViaKeyboard(trigger));
	await waitForTooltipEnter();
	expect(getDescribedText(trigger.element())).toBe('Copies the link. Copy to clipboard');
	const tooltipBounds = tooltip().element().getBoundingClientRect();
	const triggerBounds = trigger.element().getBoundingClientRect();
	expect(tooltipBounds.top - triggerBounds.bottom).toBeGreaterThan(0);
	expect(tooltipBounds.top - triggerBounds.bottom).toBeLessThan(10);
	expect(inlineCentre(tooltipBounds)).toBeCloseTo(inlineCentre(triggerBounds), 0);

	await act(() => userEvent.keyboard('{Shift}'));
	await act(() => userEvent.click(trigger));
	await act(() => userEvent.unhover(trigger));
	await act(() => userEvent.tab());
	const unused = Object.entries(handlers).filter(([, handler]) => handler.mock.calls.length === 0);
	expect(unused.map(([name]) => name)).toEqual([]);
	await expect.element(trigger).toHaveAttribute('aria-describedby', 'hint');
});

function inlineCentre(bounds: DOMRect) {
	return bounds.left + bounds.width / 2;
}

test('moves below its trigger when there is no room above', async () => {
	render(
		<Tooltip content="Copy to clipboard" placement="top">
			{({ getTriggerProps }) => <IconButton aria-label="Copy" icon="copy" {...getTriggerProps()} />}
		</Tooltip>,
	);
	const trigger = page.getByRole('button', { name: 'Copy' });

	await act(() => focusViaKeyboard(trigger));
	await waitForTooltipEnter();
	expect(tooltip().element().getBoundingClientRect().top).toBeGreaterThan(
		trigger.element().getBoundingClientRect().bottom,
	);
});

test('describes the control that Box renders through renderRoot, and keeps the ref of Box', async () => {
	const ref = createRef<HTMLElement>();
	render(
		<Scene>
			<Tooltip content="Copy to clipboard">
				{({ getTriggerProps }) => (
					<Box
						padding="space.8"
						ref={ref}
						renderRoot={(domProps) => (
							<button {...domProps} {...getTriggerProps()}>
								Copy
							</button>
						)}
					/>
				)}
			</Tooltip>
		</Scene>,
	);
	const trigger = page.getByRole('button', { name: 'Copy' });
	expect(ref.current).toBe(trigger.element());

	await act(() => focusViaKeyboard(trigger));
	await waitForTooltipEnter();
	await expect.element(tooltip()).toBeVisible();
	expect(getDescribedText(trigger.element())).toBe('Copy to clipboard');
});

test('shows on a focusable trigger that is only aria-disabled', async () => {
	render(
		<Scene>
			<Tooltip content="Copy to clipboard">
				{({ getTriggerProps }) => (
					<button aria-disabled="true" {...getTriggerProps()}>
						Copy
					</button>
				)}
			</Tooltip>
		</Scene>,
	);

	await act(() => focusViaKeyboard(page.getByRole('button', { name: 'Copy' })));
	await waitForTooltipEnter();
	await expect.element(tooltip()).toBeVisible();
});

test('shows on a pending trigger, and on a disabled one only after it is enabled', async () => {
	installFakeClock();
	const { rerender } = render(<CopyButton isPending />);
	const trigger = page.getByRole('button', { name: 'Copy' });

	await hover(trigger);
	await advance(HOVER_DELAY_MS);
	await waitForTooltipEnter();
	await expect.element(tooltip()).toBeVisible();

	// The pointer is still over the trigger when it becomes disabled. `act` is async because `Tooltip`
	// observes that change, and closes after `rerender` returns.
	await act(async () => rerender(<CopyButton isDisabled />));
	await act(() => expect.element(tooltip()).not.toBeInTheDocument());

	await hover(trigger);
	await advance(HOVER_DELAY_MS);
	expect(tooltip().elements()).toHaveLength(0);

	// The trigger becomes disabled while the tooltip waits to open.
	rerender(<CopyButton />);
	await hover(trigger);
	await advance(HOVER_DELAY_MS - 1);
	rerender(<CopyButton isDisabled />);
	await advance(1);
	await act(() => expect.element(tooltip()).not.toBeInTheDocument());

	rerender(<CopyButton />);
	await hover(trigger);
	await advance(HOVER_DELAY_MS);
	await waitForTooltipEnter();
	await expect.element(tooltip()).toBeVisible();
});

test('closes when its trigger is a focused link that becomes disabled', async () => {
	function HelpLink(props: { isDisabled?: boolean }) {
		return (
			<Scene>
				<Tooltip content="Opens the guide">
					{({ getTriggerProps }) => (
						<Link href="#guide" {...props} {...getTriggerProps()}>
							Help
						</Link>
					)}
				</Tooltip>
			</Scene>
		);
	}
	const { rerender } = render(<HelpLink />);

	await act(() => focusViaKeyboard(page.getByRole('link', { name: 'Help' })));
	await waitForTooltipEnter();
	await expect.element(tooltip()).toBeVisible();

	await act(async () => rerender(<HelpLink isDisabled />));
	await act(() => expect.element(tooltip()).not.toBeInTheDocument());
});

const SELF_CHANGE_DELAY_MS = 2000;

/** Changes in its own state after a delay, so `Tooltip` does not render again. */
function SelfChangingButton({
	change,
	...props
}: ComponentProps<'button'> & { change: 'disabled' | 'removed' | 'replaced' }) {
	const [hasChanged, setHasChanged] = useState(false);
	useEffect(() => {
		const timeout = setTimeout(() => setHasChanged(true), SELF_CHANGE_DELAY_MS);
		return () => clearTimeout(timeout);
	}, []);

	if (hasChanged && change === 'removed') return null;
	return (
		<button
			{...props}
			disabled={hasChanged && change === 'disabled'}
			key={hasChanged && change === 'replaced' ? 'replacement' : 'original'}
		>
			Copy
		</button>
	);
}

for (const change of ['disabled', 'removed', 'replaced'] as const) {
	test(`closes when its trigger is ${change} without Tooltip rendering`, async () => {
		installFakeClock();
		render(
			<Scene>
				<Tooltip content="Copy to clipboard">
					{({ getTriggerProps }) => <SelfChangingButton change={change} {...getTriggerProps()} />}
				</Tooltip>
			</Scene>,
		);
		const trigger = page.getByRole('button', { name: 'Copy' });
		// React Aria closes the tooltip of a focused trigger that becomes disabled, and of a hovered
		// trigger that leaves the page.
		if (change === 'disabled') {
			await hover(trigger);
			await advance(HOVER_DELAY_MS);
		} else {
			await act(() => focusViaKeyboard(trigger));
		}
		await waitForTooltipEnter();
		await expect.element(tooltip()).toBeVisible();

		await advance(SELF_CHANGE_DELAY_MS);
		await act(() => expect.element(tooltip()).not.toBeInTheDocument());
		for (const element of trigger.elements()) {
			expect(element).not.toHaveAttribute('aria-describedby');
		}
	});
}

for (const [name, copyButton] of Object.entries(copyButtons)) {
	test(`in a modal dialog, Tab moves on from the trigger, and Escape closes the tooltip first, with ${name}`, async () => {
		const onOpenChange = vi.fn<(isOpen: boolean) => void>();
		render(
			<DialogTrigger onOpenChange={onOpenChange}>
				<Button>Open dialog</Button>
				<Dialog
					actions={
						<>
							{copyButton}
							{copyButton}
						</>
					}
					title="Example dialog"
				>
					Dialog content.
				</Dialog>
			</DialogTrigger>,
		);
		const opener = page.getByRole('button', { name: 'Open dialog' });
		const triggers = page.getByRole('button', { name: 'Copy' });

		await act(() => focusViaKeyboard(opener));
		await act(() => userEvent.keyboard('{Enter}'));
		await act(() => focusViaKeyboard(triggers.first()));
		await act(() => focusViaKeyboard(triggers.last()));
		// Focus wraps only when the trigger lets the key reach the dialog.
		await act(() => focusViaKeyboard(triggers.first()));
		await act(() => userEvent.tab({ shift: true }));
		await expect.element(triggers.last()).toHaveFocus();
		await act(() => expect.element(tooltip()).toBeVisible());

		await act(() => userEvent.keyboard('{Escape}'));
		await act(() => expect.element(tooltip()).not.toBeInTheDocument());
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);

		await act(() => userEvent.keyboard('{Escape}'));
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
		await act(() => expect.element(opener).toHaveFocus());
	});
}

test('has no axe violations while open', async () => {
	const { container } = render(<CopyButton />);

	await act(() => focusViaKeyboard(page.getByRole('button', { name: 'Copy' })));
	const bubble = tooltip().element();
	assert(bubble instanceof HTMLElement);
	await waitForTooltipEnter();

	await expectNoAxeViolations(container);
	await expectNoAxeViolations(bubble);
});

for (const appearance of visualAppearances) {
	test(`theme matrix: ${appearance.theme} ${appearance.mode}`, { tags: ['visual'] }, async () => {
		// The capture uses this size. Resizing later would move the open tooltip outside `act`.
		await page.viewport(1024, 800);
		render(
			<Stack align="center">
				<Tooltip
					content="Copies a link to this page. Anyone who has the link can open it."
					placement="bottom"
				>
					{({ getTriggerProps }) => (
						<IconButton aria-label="Copy" icon="copy" {...getTriggerProps()} />
					)}
				</Tooltip>
			</Stack>,
			{ appearance },
		);
		await act(() => focusViaKeyboard(page.getByRole('button', { name: 'Copy' })));
		await waitForTooltipEnter();

		await captureVisualAppearance(
			page.elementLocator(document.body),
			'tooltip/default',
			appearance,
		);
	});
}
