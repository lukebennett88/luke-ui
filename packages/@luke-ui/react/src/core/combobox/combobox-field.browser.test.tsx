import { Box } from '@luke-ui/react/box';
import { ComboboxField, ComboboxItem } from '@luke-ui/react/combobox-field';
import { Icon } from '@luke-ui/react/icon';
import {
	ComboboxControl,
	ComboboxInput,
	ComboboxListBox,
	ComboboxPopover,
	ComboboxRoot,
	ComboboxTrigger,
} from '@luke-ui/react/primitives/combobox';
import { Field } from '@luke-ui/react/primitives/field';
import { createRef } from 'react';
import type { Key } from 'react-aria-components/ComboBox';
import { expect, onTestFinished, test } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/context';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { measureFieldError } from '../test-utils/measure-field-error.js';
import {
	DESKTOP_SCREEN_WIDTH,
	MOBILE_SCREEN_WIDTH,
	mockScreenWidth,
} from '../test-utils/mock-screen-width.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { pairedWellColors, surfaceColors } from '../test-utils/surface-colors.js';
import {
	captureVisual,
	captureVisualAppearance,
	emulatePointer,
	focusViaKeyboard,
	parkPointer,
	pressPointer,
	releasePointer,
	Stack,
} from '../test-utils/visual.js';
import { waitForOverlayEnter } from '../test-utils/wait-for-overlay-enter.js';

type CountryItem = {
	id: string;
	label: string;
};

const countryItems: Array<CountryItem> = [
	{ id: 'au', label: 'Australia' },
	{ id: 'ca', label: 'Canada' },
];

const sceneCountryItems: Array<CountryItem> = [
	{ id: 'au', label: 'Australia' },
	{ id: 'ca', label: 'Canada' },
	{ id: 'nz', label: 'New Zealand' },
	{ id: 'us', label: 'United States' },
	{ id: 'se', label: 'Sweden' },
];

const wrappingErrorMessage =
	'Choose a work location from the list. Locations outside your region are not available.';

const renderCountryItem = (item: CountryItem) => <ComboboxItem>{item.label}</ComboboxItem>;

function combobox(name: string): HTMLInputElement {
	const element = page.getByRole('combobox', { name }).element();
	if (!(element instanceof HTMLInputElement)) throw new Error(`Expected a combobox "${name}".`);
	return element;
}

// Luke UI widens RAC's `inputRef` to accept React Hook Form's callback ref.
test('ComboboxField resolves object and callback inputRefs, submits its value, and fires onBlur', () => {
	const inputRef = createRef<HTMLInputElement>();
	const callbackResolved: Array<HTMLElement | null> = [];
	let blurred = false;
	const { container, locator } = render(
		<>
			<ComboboxField<CountryItem>
				defaultItems={countryItems}
				description="Helpful context"
				inputRef={inputRef}
				label="Country object"
				name="country"
				onBlur={() => {
					blurred = true;
				}}
			>
				{renderCountryItem}
			</ComboboxField>
			<ComboboxField<CountryItem>
				defaultItems={countryItems}
				inputRef={(node: HTMLElement | null) => {
					callbackResolved.push(node);
				}}
				label="Country callback"
				name="country-callback"
			>
				{renderCountryItem}
			</ComboboxField>
		</>,
	);
	const objectControl = locator.getByRole('combobox', { name: 'Country object' }).element();
	const callbackControl = locator.getByRole('combobox', { name: 'Country callback' }).element();

	expect(inputRef.current).toBe(objectControl);
	expect(callbackResolved.at(-1)).toBe(callbackControl);
	expect(objectControl).toHaveAttribute('aria-describedby');
	// React Aria submits through a hidden input.
	expect(container.querySelector('input[type="hidden"][name="country"]')).not.toBeNull();

	const form = document.createElement('form');
	container.replaceWith(form);
	form.append(container);
	const namedControl = form.elements.namedItem('country');
	if (!(namedControl instanceof HTMLInputElement)) {
		throw new Error('Expected a native input named country.');
	}
	namedControl.value = 'au';
	expect(new FormData(form).get('country')).toBe('au');

	if (!(objectControl instanceof HTMLElement)) throw new Error('Expected an HTML control.');
	objectControl.focus();
	objectControl.blur();
	expect(blurred).toBe(true);

	form.remove();
});

test('ComboboxRoot and ComboboxField put id on the root element and inputId on the input', () => {
	render(
		<>
			<ComboboxRoot<CountryItem>
				className="primitive-root"
				defaultItems={countryItems}
				id="primitive-root"
				inputId="primitive-input"
			>
				<Field label="Primitive country">
					<ComboboxControl>
						<ComboboxInput />
					</ComboboxControl>
					<ComboboxPopover>
						<ComboboxListBox<CountryItem>>{renderCountryItem}</ComboboxListBox>
					</ComboboxPopover>
				</Field>
			</ComboboxRoot>
			<ComboboxField<CountryItem>
				className="field-root"
				defaultItems={countryItems}
				id="field-root"
				inputId="field-input"
				label="Field country"
			>
				{renderCountryItem}
			</ComboboxField>
		</>,
	);
	const cases = [
		{ inputId: 'primitive-input', name: 'Primitive country', rootId: 'primitive-root' },
		{ inputId: 'field-input', name: 'Field country', rootId: 'field-root' },
	];

	for (const { inputId, name, rootId } of cases) {
		const input = page.getByRole('combobox', { name }).element();
		const root = document.getElementById(rootId);

		expect(input.id).toBe(inputId);
		expect(root).toHaveClass(rootId);
		expect(root?.contains(input)).toBe(true);
	}
});

test('ComboboxField resolves an object or callback ref to the root element and inputRef to the input', () => {
	const ref = createRef<HTMLDivElement>();
	const inputRef = createRef<HTMLInputElement>();
	const callbackResolved: Array<HTMLDivElement | null> = [];
	const { locator } = render(
		<>
			<ComboboxField<CountryItem>
				defaultItems={countryItems}
				id="ref-root"
				inputRef={inputRef}
				label="Object"
				ref={ref}
			>
				{renderCountryItem}
			</ComboboxField>
			<ComboboxField<CountryItem>
				defaultItems={countryItems}
				id="callback-root"
				label="Callback"
				ref={(node) => {
					callbackResolved.push(node);
				}}
			>
				{renderCountryItem}
			</ComboboxField>
		</>,
	);
	const input = locator.getByRole('combobox', { name: 'Object' }).element();

	expect(ref.current).toBe(document.getElementById('ref-root'));
	expect(ref.current).toBeInstanceOf(HTMLDivElement);
	expect(ref.current?.contains(input)).toBe(true);
	expect(inputRef.current).toBe(input);
	expect(callbackResolved.at(-1)).toBe(document.getElementById('callback-root'));
});

test('the ComboboxField scene has no axe violations', async () => {
	const { container } = render(
		<Stack>
			<ComboboxField
				defaultItems={sceneCountryItems}
				label="Resting"
				name="resting"
				placeholder="Select a country..."
			>
				{renderCountryItem}
			</ComboboxField>
			<ComboboxField
				defaultItems={sceneCountryItems}
				description="Pick where you are based."
				label="With description"
				name="described"
			>
				{renderCountryItem}
			</ComboboxField>
			<ComboboxField
				defaultItems={sceneCountryItems}
				errorMessage="Choose a country."
				label="Invalid"
				name="invalid"
			>
				{renderCountryItem}
			</ComboboxField>
			<ComboboxField defaultItems={sceneCountryItems} isDisabled label="Disabled" name="disabled">
				{renderCountryItem}
			</ComboboxField>
		</Stack>,
	);

	await expectNoAxeViolations(container);
});

test('the ComboboxField error icon is centred on the first line and wrapped lines align with the text', () => {
	render(
		<Stack width="16rem">
			<ComboboxField
				defaultItems={sceneCountryItems}
				errorMessage={wrappingErrorMessage}
				label="Work location"
				name="work-location"
			>
				{renderCountryItem}
			</ComboboxField>
		</Stack>,
	);

	const input = page.getByRole('combobox', { name: 'Work location' }).element();
	const measurement = measureFieldError(page.getByText(wrappingErrorMessage).element());

	expect(input).toHaveAccessibleDescription(wrappingErrorMessage);
	expect(Math.abs(measurement.iconCentre - measurement.capCentre)).toBeLessThanOrEqual(0.5);
	expect(measurement.secondLineStart).toBeDefined();
	expect(measurement.secondLineStart).toBeCloseTo(measurement.firstLineStart, 0);
});

test('ComboboxField uses a mobile modal to search and select an option', async () => {
	mockScreenWidth(MOBILE_SCREEN_WIDTH);
	const inputRef = createRef<HTMLInputElement>();
	const { container } = render(
		<form aria-label="Country form" style={{ inlineSize: 'max-content' }}>
			<ComboboxField
				defaultItems={countryItems}
				defaultValue="au"
				inputRef={inputRef}
				label="Country"
				name="country"
			>
				{renderCountryItem}
			</ComboboxField>
		</form>,
	);
	const form = container.querySelector('form');
	if (form == null) throw new Error('Expected the form element.');

	const trigger = page.getByRole('button', { name: 'Country Australia' });
	const dialog = page.getByRole('dialog');
	const searchbox = page.getByRole('searchbox', { name: 'Country' });

	// The mobile composition renders a value button where the desktop one renders a text input.
	expect(inputRef.current).toBeNull();

	await userEvent.click(trigger);
	await expect.element(dialog).toBeVisible();
	expect(inputRef.current).toBe(searchbox.element());

	const modal = dialog.element().parentElement;
	const overlay = modal?.parentElement;
	if (modal == null || overlay == null) {
		throw new Error('Expected the mobile modal structure.');
	}

	// Measuring the tray only means anything once it has stopped sliding up.
	await waitForOverlayEnter(overlay);

	expect(getComputedStyle(overlay).top).toBe(`${window.scrollY}px`);

	// RAC's own `Modal` sets `--visual-viewport-height` from `useViewportSize`, so overriding it
	// stands in for the keyboard shrinking the visual viewport. `mobileModal` must take the shrunk
	// amount off `blockSize` and spend it on `paddingBlockEnd`, so the sheet keeps its content above
	// the keyboard. Every expectation is measured at runtime, so none pins a resolved spacing value.
	const restingViewportHeight = window.innerHeight;
	const keyboardInset = Math.round(restingViewportHeight / 2);
	overlay.style.setProperty('--visual-viewport-height', `${restingViewportHeight}px`);
	const trayTop = modal.getBoundingClientRect().top;
	const restingBlockSize = Number.parseFloat(getComputedStyle(modal).height);
	const restingPaddingBlockEnd = Number.parseFloat(getComputedStyle(modal).paddingBottom);
	// The tray's content box runs from its top offset to the bottom of the visual viewport.
	expect(restingBlockSize + trayTop).toBeCloseTo(restingViewportHeight, 1);

	overlay.style.setProperty(
		'--visual-viewport-height',
		`${restingViewportHeight - keyboardInset}px`,
	);
	expect(Number.parseFloat(getComputedStyle(modal).height) + trayTop).toBeCloseTo(
		restingViewportHeight - keyboardInset,
		1,
	);
	expect(Number.parseFloat(getComputedStyle(modal).paddingBottom)).toBeCloseTo(
		restingPaddingBlockEnd + keyboardInset,
		1,
	);

	const listbox = page.getByRole('listbox').element();
	// Programmatic `element.scrollTo()` does not exercise scroll chaining. Browser-computed
	// overscroll-behavior is the Luke UI-owned contract (`mobileListBox`).
	expect(getComputedStyle(listbox).overscrollBehavior).toBe('contain');

	await userEvent.click(page.getByRole('option', { name: 'Canada' }));

	await expect.poll(() => new FormData(form).get('country')).toBe('ca');
});

for (const naming of [
	{
		title: 'an aria-label',
		props: { 'aria-label': 'Country' } as const,
		triggerName: 'Australia',
		fixture: null,
	},
	{
		title: 'an aria-labelledby',
		props: { 'aria-labelledby': 'country-heading' } as const,
		triggerName: 'Australia',
		// External name stays outside the modal portal so the dialog must resolve it by id.
		fixture: <span id="country-heading">Country</span>,
	},
	{
		title: 'a visible label',
		props: { label: 'Country' } as const,
		triggerName: 'Country Australia',
		fixture: null,
	},
]) {
	test(`ComboboxField names its mobile tray dialog from ${naming.title}`, async () => {
		mockScreenWidth(MOBILE_SCREEN_WIDTH);
		render(
			<>
				{naming.fixture}
				<ComboboxField defaultItems={countryItems} defaultValue="au" {...naming.props}>
					{renderCountryItem}
				</ComboboxField>
			</>,
		);

		await userEvent.click(page.getByRole('button', { name: naming.triggerName }));
		const dialog = page.getByRole('dialog', { name: 'Country' });
		await expect.element(dialog).toBeVisible();
		await expect.element(page.getByRole('searchbox', { name: 'Country' })).toBeVisible();
	});
}

// Required markers are hidden from assistive technology, so the name does not include them.
test('a required ComboboxField marks its label with its necessityIndicator', () => {
	render(
		<>
			<ComboboxField defaultItems={countryItems} isRequired label="Required asterisk">
				{renderCountryItem}
			</ComboboxField>
			<ComboboxField
				defaultItems={countryItems}
				isRequired
				label="Required words"
				necessityIndicator="required-label"
			>
				{renderCountryItem}
			</ComboboxField>
			<ComboboxField defaultItems={countryItems} label="Optional">
				{renderCountryItem}
			</ComboboxField>
		</>,
	);
	const asterisk = combobox('Required asterisk');
	const words = combobox('Required words');
	const optional = combobox('Optional');

	expect(asterisk).toBeRequired();
	expect(asterisk.labels?.[0]?.textContent).toBe('Required asterisk\u00A0*');
	expect(words).toBeRequired();
	expect(words.labels?.[0]?.textContent).toBe('Required words\u00A0(required)');
	expect(optional).not.toBeRequired();
	expect(optional.labels?.[0]?.textContent).toBe('Optional');
});

test('an unlabeled ComboboxField exposes aria-label on the combobox', () => {
	const { locator } = render(
		<ComboboxField aria-label="Country" defaultItems={countryItems}>
			{renderCountryItem}
		</ComboboxField>,
	);

	expect(locator.getByRole('combobox', { name: 'Country' }).element()).toBeTruthy();
});

// The toggle takes the standard Button's surface, but the control already draws a border and a divider
// around it, so the Button's edge would double them.
test('the ComboboxField toggle leaves out the standard Button edge', () => {
	render(
		<ComboboxField defaultItems={countryItems} label="Country">
			{renderCountryItem}
		</ComboboxField>,
	);
	const toggle = page.getByRole('button', { name: /^Toggle options/ }).element();

	expect(getComputedStyle(toggle, '::before').content).toBe('none');
	expect(getComputedStyle(toggle).borderInlineStartStyle).toBe('solid');
});

// The clear and toggle buttons sit side by side, so WCAG 2.5.8's spacing exception cannot excuse a
// target under 24px. Applications may set a root font size below 16px.
for (const size of ['small', 'medium'] as const) {
	test(`the ${size} ComboboxField action buttons stay at least 24px at a 13px root font size`, () => {
		document.documentElement.style.fontSize = '13px';

		try {
			render(
				<ComboboxField defaultItems={countryItems} defaultValue="au" label="Country" size={size}>
					{renderCountryItem}
				</ComboboxField>,
			);

			for (const name of [/^Clear selection/, /^Toggle options/]) {
				const target = page.getByRole('button', { name }).element().getBoundingClientRect();
				expect(target.width).toBeGreaterThanOrEqual(24);
				expect(target.height).toBeGreaterThanOrEqual(24);
			}
		} finally {
			document.documentElement.style.fontSize = '';
		}
	});
}

// iOS Safari zooms into a focused input under 16px, so a coarse pointer gets the 16px metrics.
test('a small ComboboxField input computes a 16px font size with a coarse pointer', async () => {
	await emulatePointer('coarse');

	try {
		render(
			<ComboboxField defaultItems={countryItems} label="Country" size="small">
				{renderCountryItem}
			</ComboboxField>,
		);

		const input = page.getByRole('combobox', { name: 'Country' }).element();

		expect(getComputedStyle(input).fontSize).toBe('16px');
	} finally {
		await emulatePointer('fine');
	}
});

test('ComboboxField clearing the tray search clears the selection', async () => {
	mockScreenWidth(MOBILE_SCREEN_WIDTH);
	const { container } = render(
		<form aria-label="Country form">
			<ComboboxField defaultItems={countryItems} defaultValue="au" label="Country" name="country">
				{renderCountryItem}
			</ComboboxField>
		</form>,
	);
	const form = container.querySelector('form');
	if (form == null) throw new Error('Expected the form element.');

	const trigger = page.getByRole('button', { name: 'Country Australia' }).element();
	await userEvent.click(trigger);
	await expect.element(page.getByRole('dialog')).toBeVisible();

	await userEvent.click(page.getByRole('button', { name: 'Clear search' }).element());
	await userEvent.keyboard('{Escape}');
	await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();

	expect(new FormData(form).get('country')).toBe('');
	await expect.element(trigger).toHaveTextContent('');
});

test('ComboboxField leaves a consumer-controlled inputValue authoritative', async () => {
	const { locator } = render(
		<ComboboxField defaultItems={countryItems} inputValue="Aus" label="Country">
			{renderCountryItem}
		</ComboboxField>,
	);
	const input = locator.getByRole('combobox', { name: 'Country' });
	await expect.element(input).toHaveValue('Aus');

	await userEvent.click(page.getByRole('button', { name: 'Toggle options Country' }).element());
	await userEvent.click(page.getByRole('option', { name: 'Australia' }).element());
	await expect.element(input).toHaveValue('Aus');
});

test('ComboboxField clears the selection when the desktop input is emptied', async () => {
	const changes: Array<Key | null> = [];
	const { container, locator } = render(
		<form aria-label="Country form">
			<ComboboxField
				defaultItems={countryItems}
				defaultValue="au"
				label="Country"
				name="country"
				onChange={(next) => changes.push(next)}
			>
				{renderCountryItem}
			</ComboboxField>
		</form>,
	);
	const form = container.querySelector('form');
	if (form == null) throw new Error('Expected the form element.');
	const input = locator.getByRole('combobox', { name: 'Country' });
	await expect.element(input).toHaveValue('Australia');

	await userEvent.clear(input.element());
	await userEvent.keyboard('{Escape}');

	expect(new FormData(form).get('country')).toBe('');
	expect(changes).toEqual([null]);
	await expect.element(input).toHaveValue('');
});

// The clear button unmounts once nothing is left to clear, which would drop focus to the page.
test('ComboboxField returns focus to the input after the clear button clears the selection', async () => {
	render(
		<ComboboxField defaultItems={countryItems} defaultValue="au" label="Country">
			{renderCountryItem}
		</ComboboxField>,
	);
	const input = page.getByRole('combobox', { name: 'Country' });

	// Focusing the input opens the list, so close it before the clear button takes focus.
	await userEvent.keyboard('{Tab}');
	await userEvent.keyboard('{Escape}');
	await userEvent.keyboard('{Tab}');
	await expect.element(page.getByRole('button', { name: /^Clear selection/ })).toHaveFocus();
	await userEvent.keyboard('{Enter}');

	await expect.element(input).toHaveValue('');
	await expect.element(input).toHaveFocus();
});

test('an edge-to-edge ComboboxField popover stays open without horizontal scrolling', async () => {
	const horizontalScrolls: Array<number> = [];
	const onScroll = () => {
		if (window.scrollX !== 0) horizontalScrolls.push(window.scrollX);
	};
	window.addEventListener('scroll', onScroll, true);
	onTestFinished(() => {
		window.removeEventListener('scroll', onScroll, true);
		window.scrollTo(0, 0);
	});

	render(
		<ComboboxField defaultItems={countryItems} label="Country">
			{renderCountryItem}
		</ComboboxField>,
	);

	await userEvent.tab();
	await userEvent.keyboard('{ArrowDown}');

	expect(page.getByRole('dialog').elements()).toHaveLength(0);
	const listbox = page.getByRole('listbox');
	await expect.element(listbox).toBeVisible();
	const popover = listbox.element().closest('[data-trigger="ComboBox"]');
	if (popover == null) throw new Error('Expected the Combobox popover.');
	await waitForOverlayEnter(popover);
	await expect.element(listbox).toBeVisible();

	expect(window.scrollX).toBe(0);
	expect(horizontalScrolls).toEqual([]);
	expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
		document.documentElement.clientWidth,
	);

	await userEvent.click(page.getByRole('option', { name: 'Canada' }).element());
	await expect.element(page.getByRole('combobox', { name: 'Country' })).toHaveValue('Canada');
});

test('a ComboboxField popover matches the trigger width when the viewport has room', async () => {
	render(
		<div style={{ padding: '1rem' }}>
			<ComboboxField defaultItems={countryItems} label="Country">
				{renderCountryItem}
			</ComboboxField>
		</div>,
	);

	const input = page.getByRole('combobox', { name: 'Country' }).element();
	await userEvent.tab();
	await userEvent.keyboard('{ArrowDown}');

	const listbox = page.getByRole('listbox');
	await expect.element(listbox).toBeVisible();
	const popover = listbox.element().closest('[data-trigger="ComboBox"]');
	if (popover == null) throw new Error('Expected the Combobox popover.');
	await waitForOverlayEnter(popover);

	const control = input.closest('[role="group"]');
	if (control == null) throw new Error('Expected the Combobox control.');
	expect(popover.getBoundingClientRect().width).toBeCloseTo(
		control.getBoundingClientRect().width,
		0,
	);
});

const longOption = 'Saint Vincent and the Grenadines';

test('a ComboboxField popover grows past a narrow trigger to fit an option on one line', async () => {
	render(
		<Box padding="space.16">
			<Stack width="12rem">
				<ComboboxField label="Country">
					<ComboboxItem id="vc">{longOption}</ComboboxItem>
				</ComboboxField>
			</Stack>
		</Box>,
	);

	const control = page.getByRole('group').element().getBoundingClientRect();
	const popover = (await openPopover()).getBoundingClientRect();

	expect(popover.left).toBeCloseTo(control.left, 0);
	expect(popover.width).toBeGreaterThan(control.width);
	expect(option(longOption).element().getBoundingClientRect().height).toBe(40);
});

test('ComboboxField menuWidth can exceed the width the popover grows to by itself', async () => {
	render(
		<Box padding="space.16">
			<Stack width="12rem">
				<ComboboxField label="Country" menuWidth={360}>
					<ComboboxItem id="vc">{longOption.repeat(4)}</ComboboxItem>
				</ComboboxField>
			</Stack>
		</Box>,
	);

	expect((await openPopover()).getBoundingClientRect().width).toBe(360);
});

async function openPopover() {
	await userEvent.tab();
	await userEvent.keyboard('{ArrowDown}');
	const listbox = page.getByRole('listbox');
	await expect.element(listbox).toBeVisible();
	const popover = listbox.element().closest('[data-trigger="ComboBox"]');
	if (popover == null) throw new Error('Expected the Combobox popover.');
	await waitForOverlayEnter(popover);
	return popover;
}

for (const containerPadding of [0, 40] as const) {
	test(`a ComboboxField popover respects containerPadding ${containerPadding}`, async () => {
		render(
			<ComboboxField
				defaultItems={countryItems}
				label="Country"
				popoverProps={{ containerPadding }}
			>
				{renderCountryItem}
			</ComboboxField>,
		);

		await userEvent.tab();
		await userEvent.keyboard('{ArrowDown}');

		const listbox = page.getByRole('listbox');
		await expect.element(listbox).toBeVisible();
		const popover = listbox.element().closest('[data-trigger="ComboBox"]');
		if (popover == null) throw new Error('Expected the Combobox popover.');
		await waitForOverlayEnter(popover);

		const viewportInlineSize = window.visualViewport?.width ?? document.documentElement.clientWidth;
		const popoverBox = popover.getBoundingClientRect();
		expect(popoverBox.width).toBeLessThanOrEqual(viewportInlineSize - 2 * containerPadding + 0.5);
		expect(popoverBox.left).toBeGreaterThanOrEqual(containerPadding - 0.5);
		expect(popoverBox.right).toBeLessThanOrEqual(viewportInlineSize - containerPadding + 0.5);
	});
}

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(
			<Stack>
				<ComboboxField
					defaultItems={sceneCountryItems}
					label="Resting"
					name="resting"
					placeholder="Select a country..."
				>
					{renderCountryItem}
				</ComboboxField>
				<ComboboxField
					defaultItems={sceneCountryItems}
					defaultValue="ca"
					isDisabled
					label="Disabled"
					name="disabled"
				>
					{renderCountryItem}
				</ComboboxField>
				<ComboboxField
					defaultItems={sceneCountryItems}
					defaultValue="ca"
					isReadOnly
					label="Read-only"
					name="readonly"
				>
					{renderCountryItem}
				</ComboboxField>
				<ComboboxField
					defaultItems={sceneCountryItems}
					errorMessage="Choose a valid country."
					label="Invalid"
					name="invalid"
				>
					{renderCountryItem}
				</ComboboxField>
				<ComboboxField
					defaultItems={sceneCountryItems}
					defaultValue="ca"
					errorMessage="Choose a different country."
					label="Invalid with a selection"
					name="invalid-with-selection"
				>
					{renderCountryItem}
				</ComboboxField>
				<ComboboxField
					defaultItems={sceneCountryItems}
					defaultValue="ca"
					errorMessage="Choose a different country."
					label="Invalid small"
					name="invalid-small"
					size="small"
				>
					{renderCountryItem}
				</ComboboxField>
				<Stack width="16rem">
					<ComboboxField
						defaultItems={sceneCountryItems}
						errorMessage={wrappingErrorMessage}
						label="Work location"
						name="invalid-wrapping"
					>
						{renderCountryItem}
					</ComboboxField>
				</Stack>
				<ComboboxField
					defaultItems={sceneCountryItems}
					label="Small"
					name="small"
					placeholder="Small"
					size="small"
				>
					{renderCountryItem}
				</ComboboxField>
				<ComboboxField
					defaultItems={sceneCountryItems}
					label="Medium"
					name="medium"
					placeholder="Medium"
					size="medium"
				>
					{renderCountryItem}
				</ComboboxField>
				<ComboboxRoot
					defaultItems={sceneCountryItems}
					name="small-group-medium-trigger"
					size="small"
				>
					<Field label="Small group, medium trigger">
						<ComboboxControl>
							<ComboboxInput placeholder="Select a country..." />
							<ComboboxTrigger aria-label="Toggle medium trigger" size="medium">
								<Icon name="chevronDown" />
							</ComboboxTrigger>
						</ComboboxControl>
						<ComboboxPopover offset={4}>
							<ComboboxListBox>{renderCountryItem}</ComboboxListBox>
						</ComboboxPopover>
					</Field>
				</ComboboxRoot>
			</Stack>,
			{ appearance },
		);
		await captureVisualAppearance(locator, 'combobox-field/kitchen-sink', appearance);
	}
});

test('open popover', { tags: ['visual'] }, async () => {
	render(
		<Box padding="space.16">
			<ComboboxField
				defaultItems={sceneCountryItems}
				defaultValue="ca"
				label="Country"
				name="country"
			>
				{renderCountryItem}
			</ComboboxField>
		</Box>,
	);

	await userEvent.click(page.getByRole('combobox', { name: 'Country' }));
	await captureVisual(page.elementLocator(document.body), 'combobox-field/open');
});

function option(name: string) {
	return page.getByRole('option', { name });
}

/** The one option React Aria marks active. */
function activeOption(): HTMLElement {
	const active = page
		.getByRole('option')
		.elements()
		.filter((element) => element.hasAttribute('data-focused'));
	const [element] = active;
	if (active.length !== 1 || !(element instanceof HTMLElement)) {
		throw new Error(`Expected one active option, found ${active.length}.`);
	}
	return element;
}

async function waitForListBox() {
	const listbox = page.getByRole('listbox');
	await expect.element(listbox).toBeVisible();
	await waitForOverlayEnter(listbox.element().closest('[data-trigger]') ?? listbox.element());
}

test('the active ComboboxField option is the input’s active descendant, and Enter selects it', async () => {
	render(
		<ComboboxField defaultItems={sceneCountryItems} label="Country" name="country">
			{renderCountryItem}
		</ComboboxField>,
	);
	const input = combobox('Country');

	await focusViaKeyboard(page.getByRole('combobox', { name: 'Country' }));
	await userEvent.keyboard('{ArrowDown}');
	await waitForListBox();
	await userEvent.keyboard('{ArrowDown}');
	await expect.poll(() => input.getAttribute('aria-activedescendant')).toBeTruthy();

	const active = activeOption();
	expect(input).toHaveFocus();
	expect(input.getAttribute('aria-activedescendant')).toBe(active.id);
	const activeStyles = getComputedStyle(active);
	expect(activeStyles.outlineStyle).toBe('solid');
	expect(activeStyles.outlineWidth).toBe('2px');
	expect(activeStyles.outlineOffset).toBe('-2px');
	const name = active.textContent;
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
	expect(input).toHaveValue(name);
});

test('a ComboboxField with no matching options shows "No results" in the popover', async () => {
	render(
		<ComboboxField defaultItems={countryItems} label="Country" name="country">
			{renderCountryItem}
		</ComboboxField>,
	);

	await focusViaKeyboard(page.getByRole('combobox', { name: 'Country' }));
	await userEvent.keyboard('zzz');
	await expect.element(page.getByText('No results')).toBeVisible();
});

test('after the pointer leaves a ComboboxField list, Enter selects the option it left active', async () => {
	render(
		<ComboboxField defaultItems={sceneCountryItems} label="Country" name="country">
			{renderCountryItem}
		</ComboboxField>,
	);
	const input = combobox('Country');

	await userEvent.click(page.getByRole('button', { name: /Country/ }));
	await waitForListBox();
	await userEvent.hover(option('New Zealand'));
	await expect.element(option('New Zealand')).toHaveAttribute('data-focused', 'true');
	await parkPointer();
	await expect.element(option('New Zealand')).not.toHaveAttribute('data-hovered');

	expect(activeOption()).toBe(option('New Zealand').element());
	expect(input.getAttribute('aria-activedescendant')).toBe(option('New Zealand').element().id);
	await userEvent.keyboard('{Enter}');
	expect(input).toHaveValue('New Zealand');
});

// Real focus stays in the input, so its ring shows beside the active option's fill. During keyboard
// navigation a stationary pointer leaves the active option where the keyboard put it.
for (const appearance of visualAppearances) {
	test(
		`option states in ${appearance.theme} ${appearance.mode}`,
		{ tags: ['visual'] },
		async () => {
			render(
				<Box padding="space.16">
					<ComboboxField
						defaultItems={sceneCountryItems}
						defaultValue="ca"
						label="Country"
						name="country"
					>
						{renderCountryItem}
					</ComboboxField>
				</Box>,
				{ appearance },
			);
			const suffix = `${appearance.theme}-${appearance.mode}`;

			await focusViaKeyboard(page.getByRole('combobox', { name: 'Country' }));
			await userEvent.keyboard('{ArrowDown}');
			await waitForListBox();
			await expect.element(option('New Zealand')).toHaveAttribute('data-focused', 'true');
			await userEvent.hover(option('Australia'));
			await expect.element(option('Australia')).toHaveAttribute('data-hovered', 'true');
			await expect.element(option('New Zealand')).toHaveAttribute('data-focused', 'true');
			await captureVisual(
				page.elementLocator(document.body),
				`combobox-field/option-active-${suffix}`,
			);

			await userEvent.keyboard('{ArrowUp}');
			await expect.element(option('Canada')).toHaveAttribute('data-focused', 'true');
			await captureVisual(
				page.elementLocator(document.body),
				`combobox-field/option-selected-active-${suffix}`,
			);

			await pressPointer(option('Australia').element());
			try {
				await expect.element(option('Australia')).toHaveAttribute('data-pressed', 'true');
				await expect.element(option('Australia')).toHaveAttribute('data-focused', 'true');
				await captureVisual(
					page.elementLocator(document.body),
					`combobox-field/option-active-pressed-${suffix}`,
				);
			} finally {
				await releasePointer();
			}
		},
	);
}

test('mobile tray', { tags: ['visual'] }, async () => {
	await page.viewport(MOBILE_SCREEN_WIDTH, 700);
	mockScreenWidth(MOBILE_SCREEN_WIDTH);
	try {
		render(
			<Stack>
				<ComboboxField
					defaultItems={sceneCountryItems}
					description="Select where the user is located."
					label="Country"
					name="country"
					placeholder="Select a country..."
				>
					{renderCountryItem}
				</ComboboxField>
			</Stack>,
		);
		await userEvent.click(page.getByRole('button', { name: 'Country Select a country...' }));
		await waitForMobileTrayToSettle();
		await captureVisual(page.elementLocator(document.body), 'combobox-field/tray');

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(option('Australia')).toHaveAttribute('data-focused', 'true');
		await captureVisual(page.elementLocator(document.body), 'combobox-field/tray-option-active');
	} finally {
		// Screen width resets in render-setup `beforeEach`.
		await page.viewport(DESKTOP_SCREEN_WIDTH, 800);
	}
});

async function waitForMobileTrayToSettle() {
	const dialog = page.getByRole('dialog');
	await expect.element(dialog).toBeInTheDocument();
	const modal = dialog.element().parentElement;
	const overlay = modal?.parentElement;
	if (modal == null || overlay == null) throw new Error('Expected the mobile modal structure.');

	await waitForOverlayEnter(overlay);
	await expect.element(page.elementLocator(overlay)).toBeVisible();
	expect(window.innerWidth).toBe(MOBILE_SCREEN_WIDTH);
	expect(window.innerHeight).toBe(700);
	expect(window.matchMedia('(width > 450px)').matches).toBe(false);
}

for (const appearance of visualAppearances) {
	test(`the combobox control keeps its recessed surface on a solid fill in ${appearance.theme} ${appearance.mode}`, () => {
		render(
			<Box backgroundColor="accent.solid" padding="space.8">
				<ComboboxField defaultItems={countryItems} label="Country">
					{renderCountryItem}
				</ComboboxField>
			</Box>,
			{ appearance },
		);
		const control = combobox('Country').parentElement;
		if (control === null) throw new Error('Expected the combobox control.');

		expect(surfaceColors(control)).toEqual(pairedWellColors(control));
	});
}
