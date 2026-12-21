import { Button } from '@luke-ui/react/button';
import { Dialog } from '@luke-ui/react/dialog';
import { Form } from '@luke-ui/react/form';
import { Heading } from '@luke-ui/react/heading';
import {
	DialogActions,
	DialogContent,
	DialogHeader,
	DialogOverlay,
	DialogSurface,
	DialogTrigger,
} from '@luke-ui/react/primitives/dialog';
import { Text } from '@luke-ui/react/text';
import { createRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { afterEach, expect, onTestFinished, test, vi } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/context';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { emulateForcedColors, emulateReducedMotion } from '../test-utils/emulate-media.js';
import { recordFocusDescriptions } from '../test-utils/record-focus-descriptions.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisual, captureVisualAppearance } from '../test-utils/visual.js';
import { waitForOverlayEnter } from '../test-utils/wait-for-overlay-enter.js';

const observers: Array<MutationObserver> = [];

afterEach(async () => {
	for (const observer of observers) observer.disconnect();
	observers.length = 0;
	await emulateReducedMotion(false);
	await emulateForcedColors('none');
	await page.viewport(1024, 800);
});

function ControlledDialog(props: Partial<ComponentProps<typeof Dialog>>) {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<>
			<Button onPress={() => setIsOpen(true)}>Open dialog</Button>
			<Dialog
				description="Review the details before you continue."
				onOpenChange={setIsOpen}
				title="Example dialog"
				{...props}
				isOpen={isOpen}
			>
				<Button slot="close">Close</Button>
			</Dialog>
		</>
	);
}

function PendingDialog({
	onOpenChange,
	save,
}: {
	onOpenChange: (isOpen: boolean) => void;
	save: () => Promise<boolean>;
}) {
	const [isOpen, setIsOpen] = useState(false);
	const [isPending, setIsPending] = useState(false);
	function changeOpen(nextIsOpen: boolean) {
		setIsOpen(nextIsOpen);
		onOpenChange(nextIsOpen);
	}

	return (
		<DialogTrigger isOpen={isOpen} onOpenChange={changeOpen}>
			<Button>Open pending</Button>
			<Dialog
				actions={
					<>
						<Button slot="close">Cancel</Button>
						<Button
							isPending={isPending}
							onPress={() => {
								setIsPending(true);
								void save().then((isSaved) => {
									// Closes while still pending, which the caller is allowed to do.
									if (isSaved) changeOpen(false);
									setIsPending(false);
								});
							}}
						>
							Save
						</Button>
					</>
				}
				isDismissable
				isPending={isPending}
				showCloseButton
				title="Pending dialog"
			>
				Body
			</Dialog>
		</DialogTrigger>
	);
}

function dialogElement(name: string | RegExp = 'Example dialog'): HTMLElement {
	const dialog = page.getByRole('dialog', { name }).element();
	if (!(dialog instanceof HTMLElement)) throw new Error('Expected an HTML dialog element.');
	return dialog;
}

function overlayOf(dialog: Element): HTMLElement {
	const overlay = dialog.parentElement?.parentElement;
	if (overlay == null) throw new Error('Expected the dialog to sit in a surface and an overlay.');
	return overlay;
}

/** Opens the controlled example and resolves with its dialog once it has settled. */
async function openControlled(): Promise<HTMLElement> {
	await userEvent.click(page.getByRole('button', { name: 'Open dialog' }));
	const dialog = dialogElement();
	await waitForOverlayEnter(overlayOf(dialog));
	return dialog;
}

async function pressBackdrop(dialog: Element) {
	// A press near the corner lands on the overlay, outside the centred surface.
	await page.elementLocator(overlayOf(dialog)).click({ position: { x: 5, y: 5 } });
}

function resolveBackground(value: string): string {
	const probe = document.body.appendChild(document.createElement('div'));
	probe.style.backgroundColor = value;
	const resolved = getComputedStyle(probe).backgroundColor;
	probe.remove();
	return resolved;
}

test('names the dialog with its title and describes it with its description', async () => {
	render(
		<Dialog
			description="Review the details before you continue."
			isOpen
			onOpenChange={vi.fn<(isOpen: boolean) => void>()}
			title="Example dialog"
		>
			Body
		</Dialog>,
	);

	const dialog = page.getByRole('dialog', { name: 'Example dialog' });
	await expect
		.element(dialog)
		.toHaveAccessibleDescription('Review the details before you continue.');
});

test('adds no description reference without a description', async () => {
	render(
		<Dialog isOpen onOpenChange={vi.fn<(isOpen: boolean) => void>()} title="Example dialog">
			Body
		</Dialog>,
	);

	const dialog = page.getByRole('dialog', { name: 'Example dialog' });
	await expect.element(dialog).toBeVisible();
	expect(dialog.element()).not.toHaveAttribute('aria-describedby');
});

test('follows a description added and removed while the dialog stays open', async () => {
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	const { rerender } = render(
		<Dialog isOpen onOpenChange={onOpenChange} title="Example dialog">
			Body
		</Dialog>,
	);
	const dialog = page.getByRole('dialog', { name: 'Example dialog' });
	await expect.element(dialog).toBeVisible();

	rerender(
		<Dialog
			description="Added description"
			isOpen
			onOpenChange={onOpenChange}
			title="Example dialog"
		>
			Body
		</Dialog>,
	);
	await expect.element(dialog).toHaveAccessibleDescription('Added description');

	rerender(
		<Dialog isOpen onOpenChange={onOpenChange} title="Example dialog">
			Body
		</Dialog>,
	);
	await expect.element(dialog).not.toHaveAttribute('aria-describedby');
	await expect.element(dialog).toHaveAccessibleDescription('');
});

test('forwards id, className, style, and ref to the dialog element', async () => {
	const ref = createRef<HTMLElement>();
	render(
		<Dialog
			className="custom-dialog"
			id="custom-dialog-id"
			isOpen
			onOpenChange={vi.fn<(isOpen: boolean) => void>()}
			ref={ref}
			style={{ letterSpacing: '3px' }}
			title="Example dialog"
		>
			Body
		</Dialog>,
	);

	const dialog = dialogElement();

	expect(dialog).toHaveAttribute('id', 'custom-dialog-id');
	expect(dialog).toHaveClass('custom-dialog');
	expect(dialog.style.letterSpacing).toBe('3px');
	expect(ref.current).toBe(dialog);
});

test('moves focus into the dialog on open and back to the opener on close', async () => {
	render(<ControlledDialog />);
	const opener = page.getByRole('button', { name: 'Open dialog' });

	const dialog = await openControlled();
	expect(dialog.contains(document.activeElement)).toBe(true);

	await userEvent.click(page.getByRole('button', { name: 'Close' }));
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	await expect.element(opener).toHaveFocus();
});

test('a press outside the dialog closes it only when isDismissable is set', async () => {
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	const { rerender } = render(
		<Dialog isOpen onOpenChange={onOpenChange} title="Example dialog">
			Body
		</Dialog>,
	);
	const dialog = dialogElement();
	await waitForOverlayEnter(overlayOf(dialog));

	await pressBackdrop(dialog);
	expect(onOpenChange).not.toHaveBeenCalled();

	rerender(
		<Dialog isDismissable isOpen onOpenChange={onOpenChange} title="Example dialog">
			Body
		</Dialog>,
	);
	await pressBackdrop(dialog);

	expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
});

test('Buttons inside the dialog use the medium size instead of the surrounding Form size', async () => {
	render(
		<Form controlSize="small">
			<Button>Outside</Button>
			<Dialog isOpen onOpenChange={vi.fn<(isOpen: boolean) => void>()} title="Example dialog">
				<Button>Inside</Button>
			</Dialog>
		</Form>,
	);
	await waitForOverlayEnter(overlayOf(dialogElement()));

	const height = (name: string) => {
		return page.getByRole('button', { name }).element().getBoundingClientRect().height;
	};

	expect(height('Outside')).toBe(32);
	expect(height('Inside')).toBe(40);
});

test('controls inside the primitives inherit the surrounding Form size', async () => {
	render(
		<Form controlSize="small">
			<DialogOverlay isOpen>
				<DialogSurface>
					<DialogContent aria-label="Primitive">
						<Button>Inside</Button>
					</DialogContent>
				</DialogSurface>
			</DialogOverlay>
		</Form>,
	);
	await waitForOverlayEnter(overlayOf(dialogElement('Primitive')));

	expect(
		page.getByRole('button', { name: 'Inside' }).element().getBoundingClientRect().height,
	).toBe(32);
});

test('the surface keeps a visible border in forced colours', async () => {
	await emulateForcedColors('active');
	render(
		<Dialog isOpen onOpenChange={vi.fn<(isOpen: boolean) => void>()} title="Example dialog">
			Body
		</Dialog>,
	);
	const dialog = dialogElement();
	await waitForOverlayEnter(overlayOf(dialog));

	const surface = getComputedStyle(dialog.parentElement as HTMLElement);

	expect(surface.borderTopStyle).toBe('solid');
	expect(surface.borderTopWidth).not.toBe('0px');
	expect(surface.borderTopColor).toBe(resolveBackground('CanvasText'));
});

test('the surface transitions only opacity under reduced motion', async () => {
	await emulateReducedMotion(true);
	render(
		<Dialog isOpen onOpenChange={vi.fn<(isOpen: boolean) => void>()} title="Example dialog">
			Body
		</Dialog>,
	);
	const dialog = dialogElement();
	await waitForOverlayEnter(overlayOf(dialog));

	const surface = getComputedStyle(dialog.parentElement as HTMLElement);

	expect(surface.transitionProperty).toBe('opacity');
	expect(surface.translate).toBe('none');
});

test('the surface fits a narrow viewport and its body scrolls tall content', async () => {
	await page.viewport(320, 480);
	render(
		<Dialog isOpen onOpenChange={vi.fn<(isOpen: boolean) => void>()} title="Example dialog">
			<div style={{ blockSize: '1200px' }}>Tall content</div>
		</Dialog>,
	);
	const dialog = dialogElement();
	await waitForOverlayEnter(overlayOf(dialog));

	const surface = dialog.parentElement as HTMLElement;
	const box = surface.getBoundingClientRect();

	expect(box.top).toBeGreaterThanOrEqual(0);
	expect(box.left).toBeGreaterThanOrEqual(0);
	expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
	expect(box.right).toBeLessThanOrEqual(window.innerWidth);
	const body = page.getByRole('region', { name: 'Example dialog' }).element();
	expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
});

test('the surface paints the document raised colour in dark mode from its first frame', async () => {
	const firstFrames: Array<string> = [];
	const observer = new MutationObserver((records) => {
		for (const record of records) {
			for (const node of record.addedNodes) {
				if (!(node instanceof HTMLElement)) continue;
				const dialog = node.querySelector('[role="dialog"]');
				if (dialog?.parentElement) {
					firstFrames.push(getComputedStyle(dialog.parentElement).backgroundColor);
				}
			}
		}
	});
	observer.observe(document.body, { childList: true, subtree: true });
	observers.push(observer);
	render(
		<Dialog isOpen onOpenChange={vi.fn<(isOpen: boolean) => void>()} title="Example dialog">
			Body
		</Dialog>,
		{ appearance: { mode: 'dark', theme: 'tactile' } },
	);
	const dialog = dialogElement();
	await waitForOverlayEnter(overlayOf(dialog));

	const expected = resolveBackground(
		getComputedStyle(document.documentElement).getPropertyValue(
			'--luke-color-background-surface-raised',
		),
	);

	expect(getComputedStyle(dialog.parentElement as HTMLElement).backgroundColor).toBe(expected);
	expect(firstFrames[0]).toBe(expected);
});

test('has no axe violations when open', async () => {
	render(
		<Dialog
			actions={<Button slot="close">Cancel</Button>}
			description="Review the details before you continue."
			isOpen
			onOpenChange={vi.fn<(isOpen: boolean) => void>()}
			showCloseButton
			title="Example dialog"
		>
			<div style={{ blockSize: '1200px' }}>Tall content</div>
		</Dialog>,
	);
	await waitForOverlayEnter(overlayOf(dialogElement()));

	await expectNoAxeViolations(document.body);
});

test('DialogTrigger opens a primitive dialog that names, describes, and closes itself', async () => {
	render(
		<DialogTrigger>
			<Button>Open primitive</Button>
			<DialogOverlay>
				<DialogSurface>
					<DialogContent>
						<DialogHeader description="Primitive description" title="Primitive title" />
						<DialogActions>
							<Button slot="close">Done</Button>
						</DialogActions>
					</DialogContent>
				</DialogSurface>
			</DialogOverlay>
		</DialogTrigger>,
	);
	const trigger = page.getByRole('button', { name: 'Open primitive' });

	await userEvent.click(trigger);
	const dialog = page.getByRole('dialog', { name: 'Primitive title' });
	await expect.element(dialog).toHaveAccessibleDescription('Primitive description');
	await waitForOverlayEnter(overlayOf(dialog.element()));

	await userEvent.click(page.getByRole('button', { name: 'Done' }));
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	await expect.element(trigger).toHaveFocus();
});

test('shows no close button by default', async () => {
	render(
		<Dialog isOpen onOpenChange={vi.fn<(isOpen: boolean) => void>()} title="Example dialog">
			Body
		</Dialog>,
	);
	await expect.element(page.getByRole('dialog', { name: 'Example dialog' })).toBeVisible();

	await expect.element(page.getByRole('button', { name: 'Close' })).not.toBeInTheDocument();
});

test('the close button follows the title, is the first Tab stop, and closes the dialog from the keyboard', async () => {
	render(
		<DialogTrigger>
			<Button>Open dialog</Button>
			<Dialog showCloseButton title="Example dialog">
				<Button>Save</Button>
			</Dialog>
		</DialogTrigger>,
	);
	const trigger = page.getByRole('button', { name: 'Open dialog' });

	await userEvent.click(trigger);
	const dialog = page.getByRole('dialog', { name: 'Example dialog' });
	await expect.element(dialog).toHaveFocus();
	await waitForOverlayEnter(overlayOf(dialog.element()));
	const heading = page.getByRole('heading', { name: 'Example dialog' }).element();
	const closeButton = page.getByRole('button', { name: 'Close' });
	expect(
		heading.compareDocumentPosition(closeButton.element()) & Node.DOCUMENT_POSITION_FOLLOWING,
	).toBeTruthy();

	await userEvent.tab();
	await expect.element(closeButton).toHaveFocus();
	await userEvent.keyboard('{Enter}');

	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	await expect.element(trigger).toHaveFocus();
});

test('the close button does not move the title or the description', async () => {
	async function measure(showCloseButton: boolean) {
		const view = render(
			<Dialog
				description="Review the details before you continue."
				isOpen
				onOpenChange={vi.fn<(isOpen: boolean) => void>()}
				showCloseButton={showCloseButton}
				title="Example dialog"
			>
				Body
			</Dialog>,
		);
		await expect.element(page.getByRole('dialog', { name: 'Example dialog' })).toBeVisible();
		const dialogTop = dialogElement().getBoundingClientRect().top;
		const title = page.getByRole('heading', { name: 'Example dialog' }).element();
		const description = page.getByText('Review the details before you continue.').element();
		const offsets = {
			description: description.getBoundingClientRect().top - dialogTop,
			title: title.getBoundingClientRect().top - dialogTop,
		};
		view.unmount();
		return offsets;
	}

	const withoutCloseButton = await measure(false);
	const withCloseButton = await measure(true);

	// The trimmed title and the font's own cap height can differ by a fraction of a pixel.
	expect(Math.abs(withCloseButton.title - withoutCloseButton.title)).toBeLessThan(1);
	expect(Math.abs(withCloseButton.description - withoutCloseButton.description)).toBeLessThan(1);
});

test('pressing the close button asks a controlled dialog to close', async () => {
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	render(
		<Dialog isOpen onOpenChange={onOpenChange} showCloseButton title="Example dialog">
			Body
		</Dialog>,
	);
	const dialog = dialogElement();
	await waitForOverlayEnter(overlayOf(dialog));

	await userEvent.click(page.getByRole('button', { name: 'Close' }));

	expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
});

test('a composed Dialog opens from its trigger, closes with a close button, and restores focus', async () => {
	const warn = vi.spyOn(console, 'warn');
	onTestFinished(() => {
		warn.mockRestore();
	});
	render(
		<DialogTrigger>
			<Button>Open composed</Button>
			<Dialog description="Composed description" title="Composed dialog">
				<Button slot="close">Done</Button>
			</Dialog>
		</DialogTrigger>,
	);
	const trigger = page.getByRole('button', { name: 'Open composed' });
	const triggerElement = trigger.element();

	await userEvent.click(trigger);
	const dialog = page.getByRole('dialog', { name: 'Composed dialog' });
	await expect.element(dialog).toHaveAccessibleDescription('Composed description');
	await waitForOverlayEnter(overlayOf(dialog.element()));

	await userEvent.click(page.getByRole('button', { name: 'Done' }));
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	await expect.element(page.elementLocator(triggerElement)).toHaveFocus();
	expect(warn).not.toHaveBeenCalledWith(
		expect.stringContaining('state is controlled by a trigger'),
	);
});

test('isPending blocks every dismissal until it ends or the caller closes the dialog', async () => {
	const saves: Array<(isSaved: boolean) => void> = [];
	onTestFinished(() => {
		for (const resolve of saves) resolve(false);
	});
	function settleSave(isSaved: boolean) {
		const resolve = saves.shift();
		if (resolve === undefined) throw new Error('Expected a save in progress.');
		resolve(isSaved);
	}
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	render(
		<PendingDialog
			onOpenChange={onOpenChange}
			save={() =>
				new Promise<boolean>((resolve) => {
					saves.push(resolve);
				})
			}
		/>,
	);
	const trigger = page.getByRole('button', { name: 'Open pending' });
	const triggerElement = trigger.element();
	const cancel = page.getByRole('button', { name: 'Cancel' });
	const closeButton = page.getByRole('button', { name: 'Close' });

	async function openAndSave() {
		await userEvent.click(trigger);
		const dialog = page.getByRole('dialog', { name: 'Pending dialog' }).element();
		await waitForOverlayEnter(overlayOf(dialog));
		await userEvent.click(page.getByRole('button', { name: 'Save' }));
		await expect.element(cancel).toBeDisabled();
		await expect.element(closeButton).toBeDisabled();
		return dialog;
	}

	const dialog = await openAndSave();
	await userEvent.keyboard('{Escape}');
	await pressBackdrop(dialog);
	await userEvent.click(cancel, { force: true });
	await userEvent.click(closeButton, { force: true });
	expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);

	// A failed save ends pending without closing, and Escape closes the dialog again.
	settleSave(false);
	await expect.element(cancel).toBeEnabled();
	await expect.element(closeButton).toBeEnabled();
	await userEvent.keyboard('{Escape}');
	expect(onOpenChange).toHaveBeenLastCalledWith(false);
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();

	// So does a press outside it.
	const reopened = await openAndSave();
	settleSave(false);
	await expect.element(cancel).toBeEnabled();
	await pressBackdrop(reopened);
	expect(onOpenChange).toHaveBeenLastCalledWith(false);
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();

	// The caller can close the dialog while it is still pending.
	await openAndSave();
	settleSave(true);
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	expect(onOpenChange).toHaveBeenLastCalledWith(false);
	await expect.element(page.elementLocator(triggerElement)).toHaveFocus();
});

test('Dialog actions stack in source order on a narrow screen and sit in a row at the inline end otherwise', async () => {
	async function measure() {
		const view = render(
			<Dialog
				actions={
					<>
						<Button slot="close">Cancel</Button>
						<Button prominence="high">Save</Button>
					</>
				}
				isOpen
				onOpenChange={vi.fn<(isOpen: boolean) => void>()}
				title="Example dialog"
			>
				Body
			</Dialog>,
		);
		await waitForOverlayEnter(overlayOf(dialogElement()));
		const cancel = page.getByRole('button', { name: 'Cancel' }).element().getBoundingClientRect();
		const save = page.getByRole('button', { name: 'Save' }).element().getBoundingClientRect();
		const content = dialogElement();
		const style = getComputedStyle(content);
		const box = content.getBoundingClientRect();
		const contentEnd = box.right - Number.parseFloat(style.paddingInlineEnd);
		const contentWidth = contentEnd - box.left - Number.parseFloat(style.paddingInlineStart);
		view.unmount();
		return { cancel, contentEnd, contentWidth, save };
	}

	await page.viewport(360, 640);
	const narrow = await measure();
	expect(narrow.save.top).toBeGreaterThan(narrow.cancel.bottom);
	expect(narrow.save.width).toBe(narrow.cancel.width);
	expect(narrow.save.width).toBeCloseTo(narrow.contentWidth, 0);
	expect(narrow.save.right).toBeCloseTo(narrow.contentEnd, 0);

	await page.viewport(1024, 800);
	const wide = await measure();
	expect(wide.save.top).toBe(wide.cancel.top);
	expect(wide.save.left).toBeGreaterThan(wide.cancel.right);
	expect(wide.save.right).toBeCloseTo(wide.contentEnd, 0);
	expect(wide.save.width).toBeLessThan(wide.contentWidth / 2);
});

test('a tall body scrolls in a named fade region while the header and actions stay in view', async () => {
	await page.viewport(360, 480);
	render(
		<Dialog
			actions={
				<Button prominence="high" slot="close">
					Close
				</Button>
			}
			isOpen
			onOpenChange={vi.fn<(isOpen: boolean) => void>()}
			title="Example dialog"
		>
			<div style={{ blockSize: '1200px' }}>Tall content</div>
		</Dialog>,
	);
	const content = dialogElement();
	await waitForOverlayEnter(overlayOf(content));
	const surface = content.parentElement as HTMLElement;
	const title = page.getByRole('heading', { name: 'Example dialog' }).element();
	const close = page.getByRole('button', { name: 'Close' }).element();
	const body = page.getByRole('region', { name: 'Example dialog' });
	await expect.element(body).toBeInTheDocument();
	const scrollport = body.element() as HTMLElement;

	// The surface fits the viewport without scrolling, and only the body scrolls.
	expect(surface.scrollHeight).toBe(surface.clientHeight);
	expect(scrollport.scrollHeight).toBeGreaterThan(scrollport.clientHeight);
	const surfaceBox = surface.getBoundingClientRect();
	expect(surfaceBox.bottom).toBeLessThanOrEqual(window.innerHeight);

	const titleTop = title.getBoundingClientRect().top;
	const closeBottom = close.getBoundingClientRect().bottom;
	expect(closeBottom).toBeLessThanOrEqual(surfaceBox.bottom);

	scrollport.scrollTop = scrollport.scrollHeight;
	expect(scrollport.scrollTop).toBeGreaterThan(0);
	expect(title.getBoundingClientRect().top).toBe(titleTop);
	expect(close.getBoundingClientRect().bottom).toBe(closeBottom);
});

// 320 by 256 is a 1280 by 1024 window at 400% zoom. The header and stacked actions fill it, so keeping
// them in view would leave no room for the body.
test('the whole dialog scrolls in a short viewport, so the body stays reachable', async () => {
	await page.viewport(320, 256);
	render(
		<Dialog
			actions={
				<>
					<Button slot="close">Cancel</Button>
					<Button prominence="high">Save</Button>
				</>
			}
			description="Review the details before you continue."
			isOpen
			onOpenChange={vi.fn<(isOpen: boolean) => void>()}
			title="Example dialog"
		>
			<Button>Body action</Button>
		</Dialog>,
	);
	await waitForOverlayEnter(overlayOf(dialogElement()));

	for (const name of ['Body action', 'Save']) {
		const button = page.getByRole('button', { name }).element();
		button.scrollIntoView({ block: 'center' });
		const box = button.getBoundingClientRect();
		for (const y of [box.top + 1, box.bottom - 1]) {
			const hit = document.elementFromPoint(box.left + box.width / 2, y);
			expect(button.contains(hit)).toBe(true);
		}
	}
});

test('announces only the description, not longer content in children', async () => {
	render(
		<Dialog
			description="Short description"
			isOpen
			onOpenChange={vi.fn<(isOpen: boolean) => void>()}
			title="Example dialog"
		>
			<Text elementType="p">First paragraph</Text>
			<Text elementType="p">Second paragraph</Text>
		</Dialog>,
	);

	await expect
		.element(page.getByRole('dialog', { name: 'Example dialog' }))
		.toHaveAccessibleDescription('Short description');
});

test('a composed Dialog is described when it first takes focus', async () => {
	const descriptions = recordFocusDescriptions();
	render(
		<DialogTrigger>
			<Button>Open composed</Button>
			<Dialog description="Composed description" title="Composed dialog">
				Body
			</Dialog>
		</DialogTrigger>,
	);

	await userEvent.click(page.getByRole('button', { name: 'Open composed' }));
	await expect.element(page.getByRole('dialog', { name: 'Composed dialog' })).toHaveFocus();
	expect(descriptions[0]).toBe('Composed description');
});

for (const role of ['dialog', 'alertdialog'] as const) {
	for (const focusTarget of ['dialog', 'autofocused button'] as const) {
		test(`a description slot describes a primitive ${role} when focus first moves to the ${focusTarget}`, async () => {
			const descriptions = recordFocusDescriptions();
			render(
				<DialogTrigger>
					<Button>Open primitive</Button>
					<DialogOverlay>
						<DialogSurface>
							<DialogContent role={role}>
								<Heading level={2} slot="title">
									Primitive title
								</Heading>
								<Text elementType="p" slot="description">
									Primitive description
								</Text>
								{/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
								<Button autoFocus={focusTarget === 'autofocused button'} slot="close">
									Done
								</Button>
							</DialogContent>
						</DialogSurface>
					</DialogOverlay>
				</DialogTrigger>,
			);

			await userEvent.click(page.getByRole('button', { name: 'Open primitive' }));
			const focused =
				focusTarget === 'dialog'
					? page.getByRole(role, { name: 'Primitive title' })
					: page.getByRole('button', { name: 'Done' });
			await expect.element(focused).toHaveFocus();
			expect(descriptions[0]).toBe('Primitive description');
		});
	}
}

test('an explicit aria-describedby describes a primitive dialog when focus first moves into it', async () => {
	const descriptions = recordFocusDescriptions();
	render(
		<DialogTrigger>
			<Button>Open primitive</Button>
			<DialogOverlay>
				<DialogSurface>
					<DialogContent aria-describedby="own-description">
						<Heading level={2} slot="title">
							Primitive title
						</Heading>
						<Text elementType="p" id="own-description" slot="description">
							Primitive description
						</Text>
					</DialogContent>
				</DialogSurface>
			</DialogOverlay>
		</DialogTrigger>,
	);

	await userEvent.click(page.getByRole('button', { name: 'Open primitive' }));
	await expect.element(page.getByRole('dialog', { name: 'Primitive title' })).toHaveFocus();
	expect(descriptions[0]).toBe('Primitive description');
});

test('primitive class names are appended to the Luke UI classes', async () => {
	let overlayState: { isEntering: boolean; isExiting: boolean } | undefined;
	let surfaceState: { isEntering: boolean; isExiting: boolean } | undefined;
	render(
		<DialogOverlay
			className={(state) => {
				overlayState = state;
				return 'custom-overlay';
			}}
			isOpen
		>
			<DialogSurface
				className={(state) => {
					surfaceState = state;
					return 'custom-surface';
				}}
			>
				<DialogContent aria-label="Primitive" className="custom-content">
					Body
				</DialogContent>
			</DialogSurface>
		</DialogOverlay>,
	);
	const dialog = page.getByRole('dialog', { name: 'Primitive' }).element();

	expect(dialog).toHaveClass('custom-content');
	expect(dialog.className.split(' ').length).toBeGreaterThan(1);
	expect(dialog.parentElement).toHaveClass('custom-surface');
	expect(dialog.parentElement?.className.split(' ').length).toBeGreaterThan(1);
	expect(overlayOf(dialog)).toHaveClass('custom-overlay');
	expect(overlayOf(dialog).className.split(' ').length).toBeGreaterThan(1);
	expect(overlayState).toHaveProperty('isEntering');
	expect(surfaceState).toHaveProperty('isExiting');
});

for (const appearance of visualAppearances) {
	test(`theme matrix: ${appearance.theme} ${appearance.mode}`, { tags: ['visual'] }, async () => {
		render(
			<Dialog
				actions={
					<>
						<Button slot="close">Cancel</Button>
						<Button prominence="high">Save</Button>
					</>
				}
				description="Review the details before you continue."
				isOpen
				onOpenChange={vi.fn<(isOpen: boolean) => void>()}
				showCloseButton
				title="Example dialog"
			>
				Body
			</Dialog>,
			{ appearance },
		);
		await waitForOverlayEnter(overlayOf(dialogElement()));

		await captureVisualAppearance(
			page.elementLocator(document.body),
			'dialog/theme-matrix',
			appearance,
		);
	});
}

test('forced-colors open', { tags: ['visual'] }, async () => {
	await emulateForcedColors('active');
	try {
		render(
			<Dialog
				description="Review the details before you continue."
				isOpen
				onOpenChange={vi.fn<(isOpen: boolean) => void>()}
				showCloseButton
				title="Example dialog"
			>
				<Button slot="close">Cancel</Button>
			</Dialog>,
		);
		await waitForOverlayEnter(overlayOf(dialogElement()));

		await captureVisual(page.elementLocator(document.body), 'dialog/forced-colors');
	} finally {
		await emulateForcedColors('none');
	}
});
