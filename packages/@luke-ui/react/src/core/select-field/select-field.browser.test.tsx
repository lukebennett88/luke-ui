import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { act, createRef, useState } from 'react';
import type { ReactElement } from 'react';
import { SelectContext } from 'react-aria-components/Select';
import type { Key } from 'react-aria-components/Select';
import { expect, onTestFinished, test } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/context';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { expectAccessibleNameWords } from '../test-utils/expect-accessible-name-words.js';
import { getDescribedText } from '../test-utils/get-described-text.js';
import { flatAppearances, render, visualAppearances } from '../test-utils/render.js';
import { pairedColors, surfaceColors } from '../test-utils/surface-colors.js';
import {
	captureVisual,
	captureVisualAppearance,
	emulateForcedColors,
	focusViaKeyboard,
	parkPointer,
	Stack,
} from '../test-utils/visual.js';
import { waitForOverlayEnter } from '../test-utils/wait-for-overlay-enter.js';

const ICON_MASK_PATTERN = /^url\("data:image\/svg\+xml,/;

type ThemeItem = {
	id: string;
	label: string;
};

const themeItems: Array<ThemeItem> = [
	{ id: 'system', label: 'System' },
	{ id: 'light', label: 'Light' },
	{ id: 'dark', label: 'Dark' },
];

const renderThemeItem = (item: ThemeItem) => <SelectItem>{item.label}</SelectItem>;
const VISIBLE_LABEL_PATTERN = /^Theme/;

function trigger(name: RegExp | string): HTMLButtonElement {
	const element = page.getByRole('button', { name }).element();
	if (!(element instanceof HTMLButtonElement)) throw new Error(`Expected a button named ${name}.`);
	return element;
}

/** The label that names a trigger, outside the trigger itself. */
function labelFor(element: HTMLButtonElement): HTMLElement {
	const label = element
		.getAttribute('aria-labelledby')
		?.split(' ')
		.map((id) => document.getElementById(id))
		.find((candidate) => candidate != null && !element.contains(candidate));
	if (label == null) throw new Error('Expected a label for the trigger.');
	return label;
}

/** The hidden native `<select>` React Aria renders in a select root for form submission. */
function nativeSelect(rootId: string): HTMLSelectElement {
	const select = document.getElementById(rootId)?.querySelector('select');
	if (select == null) throw new Error(`Expected a native select in "${rootId}".`);
	return select;
}

function SelectFieldScene() {
	return (
		<Stack>
			<SelectField items={themeItems} label="Resting" name="resting" placeholder="Choose a theme">
				{renderThemeItem}
			</SelectField>
			<SelectField
				defaultValue="light"
				description="Choose how the app looks."
				items={themeItems}
				label="With a description"
				name="described"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField
				defaultValue="light"
				errorMessage="Choose a different theme."
				items={themeItems}
				label="Invalid"
				name="invalid"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField
				defaultValue="light"
				isDisabled
				items={themeItems}
				label="Disabled"
				name="disabled"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField defaultValue="light" items={themeItems} label="Small" name="small" size="small">
				{renderThemeItem}
			</SelectField>
			<SelectField
				defaultValue="light"
				errorMessage="Choose a different theme."
				items={themeItems}
				label="Invalid small"
				name="invalid-small"
				size="small"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField
				isRequired
				items={themeItems}
				label="Required"
				name="required"
				placeholder="Choose a theme"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField
				isRequired
				items={themeItems}
				label="Required with a label"
				name="required-label"
				necessityIndicator="required-label"
				placeholder="Choose a theme"
			>
				{renderThemeItem}
			</SelectField>
		</Stack>
	);
}

test('SelectField names the trigger from a visible label, aria-label, or aria-labelledby', () => {
	render(
		<>
			<SelectField items={themeItems} label="Visible label">
				{renderThemeItem}
			</SelectField>
			<SelectField aria-label="Hidden label" items={themeItems}>
				{renderThemeItem}
			</SelectField>
			<span id="external-label">External label</span>
			<SelectField aria-labelledby="external-label" items={themeItems}>
				{renderThemeItem}
			</SelectField>
		</>,
	);

	expect(trigger(/Visible label/)).toBeTruthy();
	expect(trigger(/Hidden label/)).toBeTruthy();
	expect(trigger(/External label/)).toBeTruthy();
	// An externally named field draws no label of its own.
	expect(page.getByText('Hidden label').elements()).toHaveLength(0);
});

test('SelectField adds aria-describedby to its own description', () => {
	render(
		<>
			<span id="external-hint">External hint</span>
			<SelectField
				aria-describedby="external-hint"
				description="Own description"
				items={themeItems}
				label="With a description"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField aria-describedby="external-hint" items={themeItems} label="Without one">
				{renderThemeItem}
			</SelectField>
		</>,
	);

	expect(getDescribedText(trigger(/With a description/))).toBe('Own description External hint');
	expect(getDescribedText(trigger(/Without one/))).toBe('External hint');
});

const indicators = ['required-asterisk', 'required-label', 'optional-label'] as const;

type RequiredNameCase = {
	/** The field, with `isRequired` and a trigger named after "Theme". */
	field: ReactElement;
	/** Words the trigger's name must contain, in any order. */
	expectedName: string;
	/** An id from React Aria or the consumer that the trigger's `aria-labelledby` must keep. */
	keptId: (element: HTMLButtonElement) => string;
	title: string;
};

const visibleLabelId = () => page.getByText(VISIBLE_LABEL_PATTERN).element().id;

const requiredNameCases: Array<RequiredNameCase> = [
	...indicators.map((necessityIndicator) => ({
		expectedName: 'Choose a theme Theme (required)',
		field: (
			<SelectField
				isRequired
				items={themeItems}
				label="Theme"
				necessityIndicator={necessityIndicator}
				placeholder="Choose a theme"
			>
				{renderThemeItem}
			</SelectField>
		),
		keptId: visibleLabelId,
		title: `a visible label with necessityIndicator="${necessityIndicator}"`,
	})),
	{
		expectedName: 'Choose a theme Theme (required)',
		field: (
			<SelectField aria-label="Theme" isRequired items={themeItems} placeholder="Choose a theme">
				{renderThemeItem}
			</SelectField>
		),
		keptId: (element) => element.id,
		title: 'aria-label',
	},
	{
		expectedName: 'Choose a theme Theme (required)',
		field: (
			<>
				<span id="consumer-label">Theme</span>
				<SelectField
					aria-labelledby="consumer-label"
					isRequired
					items={themeItems}
					placeholder="Choose a theme"
				>
					{renderThemeItem}
				</SelectField>
			</>
		),
		keptId: () => 'consumer-label',
		title: 'aria-labelledby',
	},
	{
		expectedName: 'Light Theme (required)',
		field: (
			<SelectField defaultValue="light" isRequired items={themeItems} label="Theme">
				{renderThemeItem}
			</SelectField>
		),
		keptId: visibleLabelId,
		title: 'a visible label and a selected value',
	},
];

for (const { expectedName, field, keptId, title } of requiredNameCases) {
	test(`a required SelectField with ${title} adds "(required)" to the trigger's name once`, async () => {
		render(field);
		const element = trigger(/Theme/);
		const ids = element.getAttribute('aria-labelledby')?.split(' ') ?? [];

		await expectAccessibleNameWords(element, expectedName);
		expect(ids).toContain(keptId(element));
		expect(document.getElementById(ids.at(-1) ?? '')?.textContent).toBe('(required)');
	});
}

test('an optional SelectField has no required cue in its name', async () => {
	render(
		<SelectField items={themeItems} label="Theme" placeholder="Choose a theme">
			{renderThemeItem}
		</SelectField>,
	);

	await expectAccessibleNameWords(trigger(/Theme/), 'Choose a theme Theme');
});

// Required markers are hidden from assistive technology; the trigger's cue supplies "(required)".
test('SelectField marks a required field with its necessityIndicator', async () => {
	render(
		<>
			<SelectField
				defaultValue="light"
				id="asterisk-root"
				isRequired
				items={themeItems}
				label="Asterisk field"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField
				defaultValue="light"
				id="text-root"
				isRequired
				items={themeItems}
				label="Text field"
				necessityIndicator="required-label"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField
				defaultValue="light"
				id="optional-root"
				items={themeItems}
				label="Optional field"
			>
				{renderThemeItem}
			</SelectField>
		</>,
	);

	// The trigger is a button, so the hidden native select carries the required state.
	expect(nativeSelect('asterisk-root')).toBeRequired();
	expect(labelFor(trigger(/Asterisk field/)).textContent).toBe('Asterisk field\u00A0*');
	await expectAccessibleNameWords(trigger(/Asterisk field/), 'Light Asterisk field (required)');
	expect(nativeSelect('text-root')).toBeRequired();
	expect(labelFor(trigger(/Text field/)).textContent).toBe('Text field\u00A0(required)');
	await expectAccessibleNameWords(trigger(/Text field/), 'Light Text field (required)');
	expect(nativeSelect('optional-root')).not.toBeRequired();
	expect(labelFor(trigger(/Optional field/)).textContent).toBe('Optional field');
	await expectAccessibleNameWords(trigger(/Optional field/), 'Light Optional field');
});

test('an optional SelectField with optional-label includes "(optional)" in its name once', async () => {
	render(
		<SelectField
			defaultValue="light"
			items={themeItems}
			label="Theme"
			necessityIndicator="optional-label"
		>
			{renderThemeItem}
		</SelectField>,
	);

	expect(labelFor(trigger(/Theme/)).textContent).toBe('Theme\u00A0(optional)');
	await expectAccessibleNameWords(trigger(/Theme/), 'Light Theme (optional)');
});

test('an aria-label SelectField with optional-label has no "(optional)" in its name', async () => {
	render(
		<SelectField
			aria-label="Theme"
			defaultValue="light"
			items={themeItems}
			necessityIndicator="optional-label"
		>
			{renderThemeItem}
		</SelectField>,
	);

	await expectAccessibleNameWords(trigger(/Theme/), 'Light Theme');
});

test('an aria-labelledby SelectField with optional-label has no "(optional)" in its name', async () => {
	render(
		<>
			<span id="theme-heading">Theme</span>
			<SelectField
				aria-labelledby="theme-heading"
				defaultValue="light"
				items={themeItems}
				necessityIndicator="optional-label"
			>
				{renderThemeItem}
			</SelectField>
		</>,
	);

	await expectAccessibleNameWords(trigger(/Theme/), 'Light Theme');
});

const requiredSelectContext = { isRequired: true };

test('a SelectField without isRequired keeps isRequired from React Aria context', async () => {
	render(
		<SelectContext.Provider value={requiredSelectContext}>
			<SelectField
				id="context-required"
				items={themeItems}
				label="Theme"
				placeholder="Choose a theme"
			>
				{renderThemeItem}
			</SelectField>
		</SelectContext.Provider>,
	);
	const element = trigger(/Theme/);
	const ids = element.getAttribute('aria-labelledby')?.split(' ') ?? [];

	expect(nativeSelect('context-required')).toBeRequired();
	expect(document.getElementById(ids.at(-1) ?? '')?.textContent).toBe('(required)');
	await expectAccessibleNameWords(element, 'Choose a theme Theme (required)');
});

test('SelectContext isRequired suppresses optional-label on the visible label', () => {
	render(
		<SelectContext.Provider value={requiredSelectContext}>
			<SelectField
				defaultValue="light"
				id="context-optional-label"
				items={themeItems}
				label="Theme"
				necessityIndicator="optional-label"
			>
				{renderThemeItem}
			</SelectField>
		</SelectContext.Provider>,
	);
	const element = trigger(/Theme/);
	const ids = element.getAttribute('aria-labelledby')?.split(' ') ?? [];

	expect(nativeSelect('context-optional-label')).toBeRequired();
	expect(labelFor(element).textContent).toBe('Theme');
	expect(document.getElementById(ids.at(-1) ?? '')?.textContent).toBe('(required)');
});

test('an errorMessage marks the field invalid and describes the trigger with the error', () => {
	render(
		<>
			<SelectField defaultValue="light" items={themeItems} label="Valid">
				{renderThemeItem}
			</SelectField>
			<SelectField
				defaultValue="light"
				errorMessage="Example error"
				items={themeItems}
				label="Invalid"
			>
				{renderThemeItem}
			</SelectField>
		</>,
	);
	const valid = trigger(/Valid/);
	const invalid = trigger(/Invalid/);

	expect(invalid).toHaveAccessibleDescription('Example error');
	expect(invalid.closest('[data-invalid="true"]')).not.toBeNull();
	expect(valid).toHaveAccessibleDescription('');
	expect(valid.closest('[data-invalid="true"]')).toBeNull();
	// The error icon is hidden from assistive technology, so the message does not change the name.
	expect(invalid).toHaveAccessibleName('Light Invalid');
});

test('an isRequired SelectField shows the native message after a failed submit', async () => {
	const { container } = render(
		<form aria-label="Theme form">
			<SelectField isRequired items={themeItems} label="Theme" name="theme">
				{renderThemeItem}
			</SelectField>
			<Button type="submit">Save</Button>
		</form>,
	);
	const form = container.querySelector('form');
	if (form == null) throw new Error('Expected the form element.');
	expect(trigger(/Theme/).closest('[data-invalid="true"]')).toBeNull();

	await userEvent.click(page.getByRole('button', { name: 'Save' }));

	await expect.poll(() => getDescribedText(trigger(/Theme/)).length).toBeGreaterThan(0);
	expect(trigger(/Theme/).closest('[data-invalid="true"]')).not.toBeNull();

	await userEvent.click(trigger(/Theme/));
	await userEvent.click(page.getByRole('option', { name: 'Dark' }));

	await expect.poll(() => trigger(/Theme/).closest('[data-invalid="true"]')).toBeNull();
	expect(new FormData(form).get('theme')).toBe('dark');
});

test('an uncontrolled SelectField starts from defaultValue and reports Key | null', async () => {
	const changes: Array<Key | null> = [];
	render(
		<SelectField
			defaultValue="light"
			items={themeItems}
			label="Theme"
			onChange={(next) => changes.push(next)}
		>
			{renderThemeItem}
		</SelectField>,
	);

	expect(trigger(/Theme/)).toHaveTextContent('Light');

	await userEvent.click(trigger(/Theme/));
	await userEvent.click(page.getByRole('option', { name: 'Dark' }));

	expect(changes).toEqual(['dark']);
	expect(trigger(/Theme/)).toHaveTextContent('Dark');
});

test('only the selected option shows the check, at the xsmall icon size', async () => {
	render(
		<SelectField defaultValue="light" items={themeItems} label="Theme">
			{renderThemeItem}
		</SelectField>,
	);

	await userEvent.click(trigger(/Theme/));
	const check = (name: string) => {
		return getComputedStyle(page.getByRole('option', { name }).element(), '::after');
	};

	expect(check('Light').maskImage).toMatch(ICON_MASK_PATTERN);
	expect(check('Light').inlineSize).toBe('16px');
	expect(check('Dark').content).toBe('none');
});

test('a controlled SelectField follows value and calls onChange without moving itself', async () => {
	const changes: Array<Key | null> = [];
	render(
		<>
			<SelectField
				items={themeItems}
				label="Theme"
				onChange={(next) => changes.push(next)}
				value="light"
			>
				{renderThemeItem}
			</SelectField>
			<SelectField items={themeItems} label="Empty" placeholder="Choose a theme" value={null}>
				{renderThemeItem}
			</SelectField>
		</>,
	);

	expect(trigger(/Empty/)).toHaveTextContent('Choose a theme');

	await userEvent.click(trigger(/Theme/));
	await userEvent.click(page.getByRole('option', { name: 'Dark' }));

	expect(changes).toEqual(['dark']);
	expect(trigger(/Theme/)).toHaveTextContent('Light');
});

test('SelectField accepts static SelectItem children', async () => {
	render(
		<SelectField defaultValue="b" label="Letter">
			<SelectItem id="a">Letter A</SelectItem>
			<SelectItem id="b">Letter B</SelectItem>
		</SelectField>,
	);

	expect(trigger(/Letter/)).toHaveTextContent('Letter B');

	await userEvent.click(trigger(/Letter/));
	await expect.element(page.getByRole('option', { name: 'Letter A' })).toBeVisible();
});

test('SelectField resolves ref to the root element and triggerRef to the trigger', () => {
	const ref = createRef<HTMLDivElement>();
	const triggerRef = createRef<HTMLButtonElement>();
	const callbackRoots: Array<HTMLDivElement | null> = [];
	const callbackTriggers: Array<HTMLButtonElement | null> = [];
	render(
		<>
			<SelectField
				id="example-root"
				items={themeItems}
				label="Object refs"
				ref={ref}
				triggerRef={triggerRef}
			>
				{renderThemeItem}
			</SelectField>
			<SelectField
				items={themeItems}
				label="Callback refs"
				ref={(node) => {
					callbackRoots.push(node);
				}}
				triggerRef={(node) => {
					callbackTriggers.push(node);
				}}
			>
				{renderThemeItem}
			</SelectField>
		</>,
	);
	const element = trigger(/Object refs/);
	const callbackTrigger = trigger(/Callback refs/);

	expect(ref.current).toBe(document.getElementById('example-root'));
	expect(ref.current?.contains(element)).toBe(true);
	expect(triggerRef.current).toBe(element);
	expect(callbackRoots.at(-1)?.contains(callbackTrigger)).toBe(true);
	expect(callbackRoots.at(-1)).not.toBe(ref.current);
	expect(callbackTriggers.at(-1)).toBe(callbackTrigger);
});

test('SelectField puts id on its root element and triggerId on the trigger', () => {
	render(
		<SelectField
			className="example-root"
			id="example-root"
			items={themeItems}
			label="Example field"
			triggerId="example-trigger"
		>
			{renderThemeItem}
		</SelectField>,
	);
	const element = trigger(/Example field/);
	const root = document.getElementById('example-root');

	expect(element.id).toBe('example-trigger');
	expect(root).toHaveClass('example-root');
	expect(root?.contains(element)).toBe(true);
});

test('a SelectField participates in FormData through name and form', async () => {
	const { container } = render(
		<>
			<form aria-label="Theme form" id="theme-form" />
			<SelectField
				defaultValue="light"
				form="theme-form"
				items={themeItems}
				label="Theme"
				name="theme"
			>
				{renderThemeItem}
			</SelectField>
		</>,
	);
	const form = container.querySelector('form');
	if (form == null) throw new Error('Expected the form element.');

	expect(new FormData(form).get('theme')).toBe('light');

	await userEvent.click(trigger(/Theme/));
	await userEvent.click(page.getByRole('option', { name: 'Dark' }));

	expect(new FormData(form).get('theme')).toBe('dark');
});

test("a pending SelectField keeps focus but can't open or change", async () => {
	const changes: Array<Key | null> = [];

	// React Aria announces the pending change with a message that points at the trigger by id.
	// Remove it so the message doesn't outlive the trigger.
	onTestFinished(() => {
		for (const message of document.querySelectorAll('[data-live-announcer] [role="img"]')) {
			message.remove();
		}
	});

	function Fixture() {
		const [isPending, setIsPending] = useState(false);
		return (
			<>
				<SelectField
					defaultValue="light"
					isPending={isPending}
					items={themeItems}
					label="Theme"
					onChange={(next) => changes.push(next)}
				>
					{renderThemeItem}
				</SelectField>
				<button onClick={() => setIsPending((value) => !value)} type="button">
					Toggle pending
				</button>
			</>
		);
	}

	render(<Fixture />);
	await userEvent.tab();
	expect(trigger(/Theme/)).toHaveFocus();

	// A programmatic click leaves focus on the trigger.
	const toggle = trigger('Toggle pending');
	act(() => toggle.click());

	expect(trigger(/Theme/)).toHaveFocus();
	expect(trigger(/Theme/).disabled).toBe(false);
	expect(trigger(/Theme/).tabIndex).toBe(0);

	// Playwright treats an aria-disabled button as not actionable, so force the click.
	await page.getByRole('button', { name: /Theme/ }).click({ force: true });
	expect(page.getByRole('listbox').elements()).toHaveLength(0);
	expect(changes).toEqual([]);
	expect(trigger(/Theme/)).toHaveTextContent('Light');
	expect(trigger(/Theme/)).toHaveFocus();

	act(() => toggle.click());

	expect(trigger(/Theme/)).toHaveFocus();
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByRole('listbox')).toBeVisible();
});

test('the SelectField scene has no axe violations', async () => {
	const { container } = render(<SelectFieldScene />);

	await expectNoAxeViolations(container);
});

test('an edge-to-edge SelectField popover stays open without horizontal scrolling', async () => {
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
		<SelectField items={themeItems} label="Theme" placeholder="Choose a theme">
			{renderThemeItem}
		</SelectField>,
	);

	await userEvent.tab();
	await userEvent.keyboard('{ArrowDown}');

	const listbox = page.getByRole('listbox');
	await expect.element(listbox).toBeVisible();
	const popover = listbox.element().closest('[data-trigger="Select"]');
	if (popover == null) throw new Error('Expected the Select popover.');
	await waitForOverlayEnter(popover);
	await expect.element(listbox).toBeVisible();

	expect(window.scrollX).toBe(0);
	expect(horizontalScrolls).toEqual([]);
	expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
		document.documentElement.clientWidth,
	);

	await userEvent.click(page.getByRole('option', { name: 'Dark' }).element());
	expect(trigger(/Theme/)).toHaveTextContent('Dark');
});

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<SelectFieldScene />, { appearance });
		await captureVisualAppearance(locator, 'select-field/kitchen-sink', appearance);
	}
});

test('open popover', { tags: ['visual'] }, async () => {
	render(
		<Box padding="space.16">
			<SelectField defaultValue="light" items={themeItems} label="Theme" name="theme">
				{renderThemeItem}
			</SelectField>
		</Box>,
	);

	await userEvent.click(trigger(/Theme/));
	const listbox = page.getByRole('listbox').element();
	await waitForOverlayEnter(listbox.closest('[data-trigger]') ?? listbox);
	await captureVisual(page.elementLocator(document.body), 'select-field/open');
});

function option(name: string) {
	return page.getByRole('option', { name });
}

async function waitForListBox() {
	const listbox = page.getByRole('listbox');
	await expect.element(listbox).toBeVisible();
	await waitForOverlayEnter(listbox.element().closest('[data-trigger]') ?? listbox.element());
}

// Select moves real DOM focus onto the active option. The list box names no active descendant.
test('the active SelectField option takes DOM focus, and Enter selects it', async () => {
	render(
		<SelectField items={themeItems} label="Theme" name="theme" placeholder="Choose a theme">
			{renderThemeItem}
		</SelectField>,
	);

	await focusViaKeyboard(page.getByRole('button', { name: /Theme/ }));
	await userEvent.keyboard('{ArrowDown}');
	await waitForListBox();
	await userEvent.keyboard('{ArrowDown}');
	await expect.element(option('Light')).toHaveFocus();

	const active = option('Light').element();
	expect(active).toHaveAttribute('data-focused', 'true');
	expect(page.getByRole('listbox').element()).not.toHaveAttribute('aria-activedescendant');
	const activeStyles = getComputedStyle(active);
	expect(activeStyles.outlineStyle).toBe('solid');
	expect(activeStyles.outlineWidth).toBe('2px');
	expect(activeStyles.outlineOffset).toBe('-2px');
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
	expect(trigger(/Theme/)).toHaveTextContent('Light');
});

test('after the pointer leaves a SelectField list, Enter selects the option it left active', async () => {
	render(
		<SelectField defaultValue="dark" items={themeItems} label="Theme" name="theme">
			{renderThemeItem}
		</SelectField>,
	);

	await userEvent.click(trigger(/Theme/));
	await waitForListBox();
	await userEvent.hover(option('System'));
	await expect.element(option('System')).toHaveFocus();
	await parkPointer();
	await expect.element(option('System')).not.toHaveAttribute('data-hovered');

	expect(option('System').element()).toHaveFocus();
	expect(option('System').element()).toHaveAttribute('data-focused', 'true');
	await userEvent.keyboard('{Enter}');
	await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
	expect(trigger(/Theme/)).toHaveTextContent('System');
});

test('active option by keyboard', { tags: ['visual'] }, async () => {
	render(
		<Box padding="space.16">
			<SelectField defaultValue="dark" items={themeItems} label="Theme" name="theme">
				{renderThemeItem}
			</SelectField>
		</Box>,
	);

	await focusViaKeyboard(page.getByRole('button', { name: /Theme/ }));
	await userEvent.keyboard('{ArrowDown}');
	await waitForListBox();
	await expect.element(option('Dark')).toHaveFocus();
	await captureVisual(page.elementLocator(document.body), 'select-field/option-selected-active');

	await userEvent.keyboard('{ArrowUp}');
	await expect.element(option('Light')).toHaveFocus();
	await captureVisual(page.elementLocator(document.body), 'select-field/option-active');
});

// The pointer moves the active option, and the option it leaves stays active until a key moves on.
test(
	'active option by pointer, after the pointer leaves, then ArrowDown',
	{ tags: ['visual'] },
	async () => {
		render(
			<Box padding="space.16">
				<SelectField defaultValue="dark" items={themeItems} label="Theme" name="theme">
					{renderThemeItem}
				</SelectField>
			</Box>,
		);

		await userEvent.click(trigger(/Theme/));
		await waitForListBox();
		await userEvent.hover(option('System'));
		await expect.element(option('System')).toHaveFocus();
		await captureVisual(page.elementLocator(document.body), 'select-field/option-pointer-active');

		await parkPointer();
		await expect.element(option('System')).not.toHaveAttribute('data-hovered');
		await captureVisual(page.elementLocator(document.body), 'select-field/option-pointer-left');

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(option('Light')).toHaveFocus();
		await captureVisual(
			page.elementLocator(document.body),
			'select-field/option-arrow-after-pointer',
		);
	},
);

test('forced-colors states', { tags: ['visual'] }, async () => {
	await emulateForcedColors('active');

	try {
		const { locator } = render(<SelectFieldScene />);
		await captureVisual(locator, 'select-field/forced-colors-states');
	} finally {
		await emulateForcedColors('none');
	}
});

for (const appearance of visualAppearances) {
	test(`the Select trigger pairs its Button surface on a solid fill in ${appearance.theme} ${appearance.mode}`, () => {
		render(
			<Box backgroundColor="accent.solid" padding="space.8">
				<SelectField items={themeItems} label="Theme">
					{renderThemeItem}
				</SelectField>
			</Box>,
			{ appearance },
		);
		const button = trigger(/Theme/);

		expect(surfaceColors(button)).toEqual(pairedColors(button, 'neutral.subtle'));
	});
}

// A form mixes field types, so a Select trigger must line up with a Text Input beside it. The trigger
// is a raised button and the input a recessed field, so they share their box, not their finish. The
// flat appearances check it without shadows or finishes.
for (const appearance of [...visualAppearances, ...flatAppearances]) {
	test(`the Select trigger lines up with a text input in ${appearance.theme} ${appearance.mode}`, () => {
		render(
			<>
				<SelectField items={themeItems} label="Theme">
					{renderThemeItem}
				</SelectField>
				<TextInputField label="Email" name="email" />
			</>,
			{ appearance },
		);
		const input = page.getByRole('textbox', { name: 'Email' }).element();
		const control = getComputedStyle(input.parentElement ?? input);
		const button = getComputedStyle(trigger(/Theme/));
		// The input's border is inside its box, so the trigger pads the same width to start its text
		// where the input does.
		const textStart = (computed: CSSStyleDeclaration) => {
			return parseFloat(computed.borderInlineStartWidth) + parseFloat(computed.paddingInlineStart);
		};

		expect(button.blockSize).toBe(control.blockSize);
		expect(button.borderRadius).toBe(control.borderRadius);
		expect(textStart(button)).toBe(
			parseFloat(control.borderInlineStartWidth) +
				parseFloat(getComputedStyle(input).paddingInlineStart),
		);
	});
}
