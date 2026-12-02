import { AlertDialog, DialogTrigger } from '@luke-ui/react/alert-dialog';
import { Button } from '@luke-ui/react/button';
import { Text } from '@luke-ui/react/text';
import { useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { assert, expect, onTestFinished, test, vi } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/context';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { recordFocusDescriptions } from '../test-utils/record-focus-descriptions.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance } from '../test-utils/visual.js';
import { waitForOverlayEnter } from '../test-utils/wait-for-overlay-enter.js';

function alertDialog() {
	return page.getByRole('alertdialog', { name: 'Delete project?' });
}

function overlayOf(dialog: Element): HTMLElement {
	const overlay = dialog.parentElement?.parentElement;
	if (overlay == null) throw new Error('Expected the dialog to sit in a surface and an overlay.');
	return overlay;
}

async function pressBackdrop(dialog: Element) {
	// A press near the corner lands on the overlay, outside the centred surface.
	await page.elementLocator(overlayOf(dialog)).click({ position: { x: 5, y: 5 } });
}

/** A promise the test settles, standing in for a slow confirmation. */
function deferred() {
	let resolve: (() => void) | undefined;
	const promise = new Promise<void>((resolvePromise) => {
		resolve = resolvePromise;
	});
	onTestFinished(() => {
		resolve?.();
	});
	assert(resolve, 'expected the promise callback to be set');
	return { promise, resolve };
}

function TriggeredAlertDialog(props: {
	confirmAction: (renderProps: { close: () => void }) => void | Promise<void>;
	onOpenChange?: (isOpen: boolean) => void;
}) {
	return (
		<DialogTrigger onOpenChange={props.onOpenChange}>
			<Button tone="danger">Delete project</Button>
			<AlertDialog
				confirmAction={props.confirmAction}
				confirmLabel="Delete"
				description="This cannot be undone."
				title="Delete project?"
			/>
		</DialogTrigger>
	);
}

async function openFromTrigger() {
	const trigger = page.getByRole('button', { name: 'Delete project' });
	const triggerElement = trigger.element();
	await userEvent.click(trigger);
	await waitForOverlayEnter(overlayOf(alertDialog().element()));
	return page.elementLocator(triggerElement);
}

test('names an alertdialog and focuses Cancel, with the description already linked, when it opens', async () => {
	const descriptions = recordFocusDescriptions();
	render(<TriggeredAlertDialog confirmAction={vi.fn<() => void>()} />);

	await openFromTrigger();

	await expect.element(page.getByRole('button', { name: 'Cancel' })).toHaveFocus();
	expect(descriptions[0]).toBe('This cannot be undone.');
});

test('a press outside does not close it, and Escape cancels and restores focus', async () => {
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	render(<TriggeredAlertDialog confirmAction={vi.fn<() => void>()} onOpenChange={onOpenChange} />);
	const trigger = await openFromTrigger();

	await pressBackdrop(alertDialog().element());
	expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);

	await userEvent.keyboard('{Escape}');
	expect(onOpenChange).toHaveBeenLastCalledWith(false);
	await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
	await expect.element(trigger).toHaveFocus();
});

test('confirmAction runs once, blocks dismissal while pending, and closes only when it calls close', async () => {
	const confirmation = deferred();
	const confirmAction = vi.fn<(renderProps: { close: () => void }) => Promise<void>>(
		async ({ close }) => {
			await confirmation.promise;
			close();
		},
	);
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	render(<TriggeredAlertDialog confirmAction={confirmAction} onOpenChange={onOpenChange} />);
	const trigger = await openFromTrigger();
	const confirm = page.getByRole('button', { name: 'Delete', exact: true });

	await userEvent.click(confirm);
	await expect.poll(() => confirm.element().getAttribute('data-pending')).toBe('true');
	await userEvent.click(confirm, { force: true });
	await userEvent.keyboard('{Escape}');
	await userEvent.click(page.getByRole('button', { name: 'Cancel' }), { force: true });

	expect(confirmAction).toHaveBeenCalledOnce();
	await expect.element(page.getByRole('button', { name: 'Cancel' })).toBeDisabled();
	expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);

	confirmation.resolve();
	await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
	await expect.element(trigger).toHaveFocus();
});

test('stays open after confirmAction settles without calling close, so a caught error can be retried', async () => {
	let attempts = 0;
	function RetryingAlertDialog() {
		const [error, setError] = useState<string>();

		return (
			<DialogTrigger>
				<Button tone="danger">Delete project</Button>
				<AlertDialog
					confirmAction={async ({ close }) => {
						attempts += 1;
						setError(undefined);
						await Promise.resolve();
						if (attempts === 1) {
							setError('The project could not be deleted.');
							return;
						}
						close();
					}}
					confirmLabel="Delete"
					description="This cannot be undone."
					title="Delete project?"
				>
					{error ? (
						<Text color="danger" elementType="p" role="alert">
							{error}
						</Text>
					) : null}
				</AlertDialog>
			</DialogTrigger>
		);
	}
	render(<RetryingAlertDialog />);
	await openFromTrigger();
	const confirm = page.getByRole('button', { name: 'Delete', exact: true });

	await userEvent.click(confirm);
	await expect
		.element(page.getByRole('alert'))
		.toHaveTextContent('The project could not be deleted.');
	await expect.element(confirm).not.toHaveAttribute('data-pending');
	await expect.element(page.getByRole('button', { name: 'Cancel' })).toBeEnabled();

	await userEvent.click(confirm);
	await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
	expect(attempts).toBe(2);
});

test('an uncaught confirmAction error reaches the error boundary', async () => {
	render(
		<ErrorBoundary
			fallbackRender={({ error }) => (
				<p role="status">{error instanceof Error ? error.message : 'Unknown error'}</p>
			)}
		>
			<AlertDialog
				confirmAction={async () => {
					throw new Error('delete failed');
				}}
				confirmLabel="Delete"
				description="This cannot be undone."
				isOpen
				onOpenChange={vi.fn<(isOpen: boolean) => void>()}
				title="Delete project?"
			/>
		</ErrorBoundary>,
	);
	await waitForOverlayEnter(overlayOf(alertDialog().element()));

	await userEvent.click(page.getByRole('button', { name: 'Delete', exact: true }));

	await expect.element(page.getByRole('status')).toHaveTextContent('delete failed');
});

test('reopening during the exit animation starts a fresh confirmation that an earlier one cannot close', async () => {
	const gate = deferred();
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	const confirmAction = vi.fn<(renderProps: { close: () => void }) => Promise<void>>(
		async () => {},
	);
	confirmAction.mockImplementationOnce(async ({ close }) => {
		await gate.promise;
		close();
	});
	function ControlledAlertDialog({ isOpen }: { isOpen: boolean }) {
		return (
			<AlertDialog
				confirmAction={confirmAction}
				confirmLabel="Delete"
				description="This cannot be undone."
				isOpen={isOpen}
				onOpenChange={onOpenChange}
				title="Delete project?"
			/>
		);
	}
	const { rerender } = render(<ControlledAlertDialog isOpen />);
	const overlay = overlayOf(alertDialog().element());
	await waitForOverlayEnter(overlay);
	await userEvent.click(page.getByRole('button', { name: 'Delete' }));
	await expect.element(page.getByRole('button', { name: 'Cancel' })).toBeDisabled();

	// The caller closes the dialog while the confirmation runs, then opens it again mid-exit.
	rerender(<ControlledAlertDialog isOpen={false} />);
	await expect.poll(() => overlay.hasAttribute('data-exiting')).toBe(true);
	rerender(<ControlledAlertDialog isOpen />);
	await waitForOverlayEnter(overlayOf(alertDialog().element()));
	await expect.element(page.getByRole('button', { name: 'Cancel' })).toBeEnabled();

	gate.resolve();
	await confirmAction.mock.results[0]?.value;
	expect(onOpenChange).not.toHaveBeenCalled();
	await expect.element(alertDialog()).toBeVisible();

	await userEvent.click(page.getByRole('button', { name: 'Delete' }));
	expect(confirmAction).toHaveBeenCalledTimes(2);
});

test('a controlled dialog asks to close through onOpenChange, and external isPending blocks Escape and Cancel', async () => {
	const onOpenChange = vi.fn<(isOpen: boolean) => void>();
	const { rerender } = render(
		<AlertDialog
			confirmAction={({ close }) => close()}
			confirmLabel="Delete"
			description="This cannot be undone."
			isOpen
			onOpenChange={onOpenChange}
			title="Delete project?"
		/>,
	);
	await waitForOverlayEnter(overlayOf(alertDialog().element()));

	await userEvent.click(page.getByRole('button', { name: 'Delete', exact: true }));
	expect(onOpenChange).toHaveBeenLastCalledWith(false);
	await expect.element(alertDialog()).toBeVisible();

	onOpenChange.mockClear();
	rerender(
		<AlertDialog
			confirmAction={vi.fn<() => void>()}
			confirmLabel="Delete"
			description="This cannot be undone."
			isOpen
			isPending
			onOpenChange={onOpenChange}
			title="Delete project?"
		/>,
	);
	await expect
		.element(page.getByRole('button', { name: 'Delete', exact: true }))
		.toHaveAttribute('data-pending', 'true');
	await userEvent.keyboard('{Escape}');
	await userEvent.click(page.getByRole('button', { name: 'Cancel' }), { force: true });

	expect(onOpenChange).not.toHaveBeenCalled();
});

test('has no axe violations when open', async () => {
	render(
		<AlertDialog
			confirmAction={vi.fn<() => void>()}
			confirmLabel="Delete"
			description="This cannot be undone."
			isOpen
			onOpenChange={vi.fn<(isOpen: boolean) => void>()}
			title="Delete project?"
		/>,
	);
	await waitForOverlayEnter(overlayOf(alertDialog().element()));

	// A pending Button announces through React Aria's live announcer, which outlives an earlier
	// test, so scope axe to this dialog's overlay.
	await expectNoAxeViolations(overlayOf(alertDialog().element()));
});

for (const appearance of visualAppearances) {
	test(`theme matrix: ${appearance.theme} ${appearance.mode}`, { tags: ['visual'] }, async () => {
		render(
			<AlertDialog
				confirmAction={vi.fn<() => void>()}
				confirmLabel="Delete"
				description="This cannot be undone."
				isOpen
				onOpenChange={vi.fn<(isOpen: boolean) => void>()}
				title="Delete project?"
			/>,
			{ appearance },
		);
		await waitForOverlayEnter(overlayOf(alertDialog().element()));

		await captureVisualAppearance(
			page.elementLocator(document.body),
			'alert-dialog/default',
			appearance,
		);
	});
}
