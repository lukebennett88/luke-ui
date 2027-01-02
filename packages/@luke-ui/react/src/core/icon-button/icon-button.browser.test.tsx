import { IconButton } from '@luke-ui/react/icon-button';
import { act, createRef } from 'react';
import { expect, test, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/context';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { getDescribedText } from '../test-utils/get-described-text.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance, focusViaKeyboard, Grid } from '../test-utils/visual.js';
import { waitForOverlayEnter } from '../test-utils/wait-for-overlay-enter.js';

function IconButtonScene() {
	return (
		<Grid columns={4}>
			<IconButton aria-label="Add small" icon="add" size="small" />
			<IconButton aria-label="Add medium" icon="add" size="medium" />
			<IconButton aria-label="Disabled" icon="delete" isDisabled size="small" />
			<IconButton aria-label="Pending" icon="add" isPending size="medium" />
			<IconButton aria-label="Standard" icon="add" />
			<IconButton aria-label="Low" icon="add" prominence="low" />
			<IconButton aria-label="High" icon="add" prominence="high" />
			<IconButton aria-label="Danger high" icon="delete" tone="danger" prominence="high" />
		</Grid>
	);
}

test('the IconButton scene has no axe violations', async () => {
	const { container } = render(<IconButtonScene />);

	await expectNoAxeViolations(container);
});

test('shows its tooltip and keeps its own name, ref, description, and focus handler', async () => {
	const onFocus = vi.fn<() => void>();
	const ref = createRef<HTMLButtonElement>();
	render(
		<>
			<IconButton
				aria-describedby="hint"
				aria-label="Copy"
				icon="copy"
				onFocus={onFocus}
				ref={ref}
				tooltip="Copy to clipboard"
			/>
			<p id="hint">Example hint.</p>
		</>,
	);
	const button = page.getByRole('button', { exact: true, name: 'Copy' });

	await act(() => focusViaKeyboard(button));
	await act(() => waitForOverlayEnter(page.getByRole('tooltip').element()));
	await expect.element(page.getByRole('tooltip')).toHaveTextContent('Copy to clipboard');
	expect(getDescribedText(button.element())).toBe('Example hint. Copy to clipboard');
	expect(onFocus).toHaveBeenCalledOnce();
	expect(ref.current).toBe(button.element());
});

test('a tooltip that repeats its aria-label shows without describing it', async () => {
	function Scene(props: { 'aria-describedby'?: string }) {
		return (
			<>
				<IconButton {...props} aria-label="Copy" icon="copy" tooltip="Copy" />
				<p id="hint">Example hint.</p>
			</>
		);
	}
	const { rerender } = render(<Scene />);
	const button = page.getByRole('button', { name: 'Copy' });
	const tooltip = page.getByRole('tooltip');

	await act(() => focusViaKeyboard(button));
	await act(() => waitForOverlayEnter(tooltip.element()));
	await expect.element(tooltip).toBeVisible();
	await expect.element(button).not.toHaveAttribute('aria-describedby');

	rerender(<Scene aria-describedby="hint" />);
	await expect.element(tooltip).toBeVisible();
	await expect.element(button).toHaveAttribute('aria-describedby', 'hint');
});

test('a tooltip that repeats its aria-labelledby text still describes it', async () => {
	render(
		<>
			<IconButton aria-labelledby="name" icon="copy" tooltip="Copy" />
			<span id="name">Copy</span>
		</>,
	);
	const button = page.getByRole('button', { name: 'Copy' });

	await act(() => focusViaKeyboard(button));
	await act(() => waitForOverlayEnter(page.getByRole('tooltip').element()));
	await expect.element(page.getByRole('tooltip')).toBeVisible();
	expect(getDescribedText(button.element())).toBe('Copy');
});

test('shows its tooltip while pending, and closes it when disabled', async () => {
	const props = { 'aria-label': 'Copy', icon: 'copy', tooltip: 'Copy to clipboard' } as const;
	const { rerender } = render(<IconButton {...props} isPending />);
	const tooltip = page.getByRole('tooltip');

	await act(() => focusViaKeyboard(page.getByRole('button', { name: 'Copy' })));
	await act(() => waitForOverlayEnter(tooltip.element()));
	await expect.element(tooltip).toBeVisible();

	await act(async () => rerender(<IconButton {...props} isDisabled />));
	await act(() => expect.element(tooltip).not.toBeInTheDocument());
});

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<IconButtonScene />, { appearance });
		await captureVisualAppearance(locator, 'icon-button/kitchen-sink', appearance);
	}
});
