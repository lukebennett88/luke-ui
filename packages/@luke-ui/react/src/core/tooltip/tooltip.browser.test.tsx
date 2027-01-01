import { Button } from '@luke-ui/react/button';
import { Dialog } from '@luke-ui/react/dialog';
import { IconButton } from '@luke-ui/react/icon-button';
import { Link } from '@luke-ui/react/link';
import { Tooltip } from '@luke-ui/react/tooltip';
import { act, createRef } from 'react';
import type { ReactNode } from 'react';
import { assert, expect, onTestFinished, test, vi } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/context';
import type { Locator } from 'vite-plus/test/context';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { getDescribedText } from '../test-utils/get-described-text.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { Stack, captureVisualAppearance, focusViaKeyboard } from '../test-utils/visual.js';
import { waitForOverlayEnter } from '../test-utils/wait-for-overlay-enter.js';

const HOVER_DELAY_MS = 600;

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
});

function inlineCentre(bounds: DOMRect) {
	return bounds.left + bounds.width / 2;
}

test('shows on a pending trigger but not a disabled one', async () => {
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

test('Tab moves on from the trigger inside a modal dialog', async () => {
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
			onOpenChange={vi.fn<(isOpen: boolean) => void>()}
			title="Example dialog"
		>
			Dialog content.
		</Dialog>,
	);
	const search = page.getByRole('button', { name: 'Search' });

	await focusViaKeyboard(search);
	await focusViaKeyboard(page.getByRole('button', { name: 'Copy' }));
	await userEvent.tab();
	await expect.element(search).toHaveFocus();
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
