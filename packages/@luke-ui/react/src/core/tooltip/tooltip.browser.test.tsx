import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Dialog, DialogTrigger } from '@luke-ui/react/dialog';
import { IconButton } from '@luke-ui/react/icon-button';
import { Link } from '@luke-ui/react/link';
import { Tooltip } from '@luke-ui/react/tooltip';
import { act, createRef, useEffect, useState } from 'react';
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

/** Puts the hover delay on a fake clock. `userEvent` and polling keep their own timers. */
function installFakeClock() {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
	onTestFinished(() => {
		vi.useRealTimers();
	});
}

function advance(milliseconds: number) {
	act(() => {
		vi.advanceTimersByTime(milliseconds);
	});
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

test('opens at once on keyboard focus, and after a delay on hover', async () => {
	installFakeClock();
	render(<CopyButton />);
	const trigger = page.getByRole('button', { name: 'Copy' });

	await focusViaKeyboard(trigger);
	await expect.element(tooltip()).toHaveTextContent('Copy to clipboard');
	expect(getDescribedText(trigger.element())).toBe('Copy to clipboard');
	await userEvent.tab();
	await expect.element(tooltip()).not.toBeInTheDocument();

	// React Aria skips the delay for a short time after a tooltip closes.
	advance(HOVER_DELAY_MS);
	await hover(trigger);
	advance(HOVER_DELAY_MS - 1);
	expect(tooltip().elements()).toHaveLength(0);
	advance(1);
	expect(tooltip().elements()).toHaveLength(1);
});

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
		advance(HOVER_DELAY_MS);
		await waitForOverlayEnter(tooltip().element());

		await hover(tooltip());
		expect(tooltip().element().matches(':hover')).toBe(true);
		advance(CLOSE_DELAY_MS);
		expect(trigger.element()).toHaveAttribute('aria-describedby', tooltip().element().id);

		await hover(page.getByRole('button', { name: 'Next' }));
		advance(CLOSE_DELAY_MS);
		await expect.element(tooltip()).not.toBeInTheDocument();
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
	await focusViaKeyboard(page.getByRole('button', { name: 'Open dialog' }));
	await hover(page.getByRole('button', { name: 'Copy' }));
	advance(HOVER_DELAY_MS);
	await waitForOverlayEnter(tooltip().element());
	await hover(tooltip());

	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByRole('dialog', { name: 'Example dialog' })).toBeVisible();
	await expect.element(tooltip()).not.toBeInTheDocument();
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

	await focusViaKeyboard(trigger);
	await waitForOverlayEnter(tooltip().element());
	expect(getDescribedText(trigger.element())).toBe('Copies the link. Copy to clipboard');
	const tooltipBounds = tooltip().element().getBoundingClientRect();
	const triggerBounds = trigger.element().getBoundingClientRect();
	expect(tooltipBounds.top - triggerBounds.bottom).toBeGreaterThan(0);
	expect(tooltipBounds.top - triggerBounds.bottom).toBeLessThan(10);
	expect(inlineCentre(tooltipBounds)).toBeCloseTo(inlineCentre(triggerBounds), 0);

	await userEvent.keyboard('{Shift}');
	await userEvent.click(trigger);
	await userEvent.unhover(trigger);
	await userEvent.tab();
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

	await focusViaKeyboard(trigger);
	await waitForOverlayEnter(tooltip().element());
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

	await focusViaKeyboard(trigger);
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

	await focusViaKeyboard(page.getByRole('button', { name: 'Copy' }));
	await expect.element(tooltip()).toBeVisible();
});

test('shows on a pending trigger, and on a disabled one only after it is enabled', async () => {
	installFakeClock();
	const { rerender } = render(<CopyButton isPending />);
	const trigger = page.getByRole('button', { name: 'Copy' });

	await hover(trigger);
	advance(HOVER_DELAY_MS);
	await expect.element(tooltip()).toBeVisible();

	// The pointer is still over the trigger when it becomes disabled.
	rerender(<CopyButton isDisabled />);
	await expect.element(tooltip()).not.toBeInTheDocument();

	await hover(trigger);
	advance(HOVER_DELAY_MS);
	expect(tooltip().elements()).toHaveLength(0);

	// The trigger becomes disabled while the tooltip waits to open.
	rerender(<CopyButton />);
	await hover(trigger);
	advance(HOVER_DELAY_MS - 1);
	rerender(<CopyButton isDisabled />);
	advance(1);
	await expect.element(tooltip()).not.toBeInTheDocument();

	rerender(<CopyButton />);
	await hover(trigger);
	advance(HOVER_DELAY_MS);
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

	await focusViaKeyboard(page.getByRole('link', { name: 'Help' }));
	await expect.element(tooltip()).toBeVisible();

	rerender(<HelpLink isDisabled />);
	await expect.element(tooltip()).not.toBeInTheDocument();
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
			advance(HOVER_DELAY_MS);
		} else {
			await focusViaKeyboard(trigger);
		}
		await expect.element(tooltip()).toBeVisible();

		advance(SELF_CHANGE_DELAY_MS);
		await expect.element(tooltip()).not.toBeInTheDocument();
		for (const element of trigger.elements()) {
			expect(element).not.toHaveAttribute('aria-describedby');
		}
	});
}

test('in a modal dialog, Escape closes the tooltip first, and Tab moves on from the trigger', async () => {
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	render(
		<Dialog
			actions={
				<>
					<IconButton aria-label="Search" icon="search" />
					<Tooltip content="Copy to clipboard">
						{({ getTriggerProps }) => (
							<IconButton aria-label="Copy" icon="copy" {...getTriggerProps()} />
						)}
					</Tooltip>
				</>
			}
			isOpen
			onOpenChange={onOpenChange}
			title="Example dialog"
		>
			Dialog content.
		</Dialog>,
	);
	const search = page.getByRole('button', { name: 'Search' });

	await focusViaKeyboard(search);
	await focusViaKeyboard(page.getByRole('button', { name: 'Copy' }));
	await expect.element(tooltip()).toBeVisible();

	await userEvent.keyboard('{Escape}');
	await expect.element(tooltip()).not.toBeInTheDocument();
	expect(onOpenChange).not.toHaveBeenCalled();

	await userEvent.tab();
	await expect.element(search).toHaveFocus();
	await userEvent.keyboard('{Escape}');
	expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
});

test('has no axe violations while open', async () => {
	const { container } = render(<CopyButton />);

	await focusViaKeyboard(page.getByRole('button', { name: 'Copy' }));
	const bubble = tooltip().element();
	assert(bubble instanceof HTMLElement);
	await waitForOverlayEnter(bubble);

	await expectNoAxeViolations(container);
	await expectNoAxeViolations(bubble);
});

for (const appearance of visualAppearances) {
	test(`theme matrix: ${appearance.theme} ${appearance.mode}`, { tags: ['visual'] }, async () => {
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
		await focusViaKeyboard(page.getByRole('button', { name: 'Copy' }));
		await waitForOverlayEnter(tooltip().element());

		await captureVisualAppearance(
			page.elementLocator(document.body),
			'tooltip/default',
			appearance,
		);
	});
}
