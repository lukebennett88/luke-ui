import { Strong } from '@luke-ui/react/strong';
import { SwitchField } from '@luke-ui/react/switch-field';
import { Text } from '@luke-ui/react/text';
import { createRef } from 'react';
import { expect, test } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/context';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { getDescribedText } from '../test-utils/get-described-text.js';
import { getTextStart, measureFieldError } from '../test-utils/measure-field-error.js';
import { flatAppearances, render, visualAppearances } from '../test-utils/render.js';
import {
	captureVisual,
	captureVisualAppearance,
	emulateForcedColors,
	focusViaKeyboard,
	Stack,
} from '../test-utils/visual.js';

function SwitchScene() {
	return (
		<Stack>
			<SwitchField label="Off" name="off" />
			<SwitchField defaultSelected label="On" name="on" />
			<SwitchField isDisabled label="Disabled off" name="disabled-off" />
			<SwitchField defaultSelected isDisabled label="Disabled on" name="disabled-on" />
			<SwitchField
				errorMessage="Turn this on to continue."
				label="Invalid off"
				name="invalid-off"
			/>
			<SwitchField
				defaultSelected
				errorMessage="Choose another setting."
				label="Invalid on"
				name="invalid-on"
			/>
			<SwitchField
				description="Receive updates by email."
				label="Email notifications"
				name="description-small"
				size="small"
			/>
			<SwitchField
				defaultSelected
				description="Receive updates by email."
				label="Email notifications"
				name="description-medium"
			/>
			<Text elementType="div" typography="heading3">
				<SwitchField
					label="heading3: This label wraps to show that the track aligns with its first line."
					name="text-heading3"
				/>
			</Text>
		</Stack>
	);
}

/** The input for a switch, found by its accessible name. */
function switchInput(name: string): HTMLInputElement {
	const element = page.getByRole('switch', { name }).element();
	if (!(element instanceof HTMLInputElement)) throw new Error(`Expected a switch "${name}".`);
	return element;
}

/** The native `<label>` that holds a switch's control and label text. */
function labelFor(input: HTMLInputElement): HTMLLabelElement {
	const label = input.closest('label');
	if (label == null) throw new Error('Expected the switch input inside a label.');
	return label;
}

/** The track inside a switch's label. */
function controlFor(input: HTMLInputElement): HTMLElement {
	const control = labelFor(input).querySelector('[aria-hidden="true"]');
	if (!(control instanceof HTMLElement)) throw new Error('Expected the switch control.');
	return control;
}

for (const [size, height] of [
	['small', 16],
	['medium', 20],
] as const) {
	test(`the ${size} switch retains its track dimensions`, () => {
		const { locator } = render(<SwitchField label="Notifications" size={size} />);
		const input = locator
			.getByRole('switch', { name: 'Notifications' })
			.element() as HTMLInputElement;
		const track = controlFor(input).getBoundingClientRect();
		expect(track.height).toBe(height);
		expect(track.width).toBe(height * 1.75);
	});
}

test('SwitchField resolves ref to the root, inputRef to the input, and joins a form', async () => {
	const ref = createRef<HTMLDivElement>();
	const inputRef = createRef<HTMLInputElement>();
	const callbackResolved: Array<HTMLElement | null> = [];
	render(
		<form data-testid="form">
			<SwitchField inputRef={inputRef} label="Notifications" name="notifications" ref={ref} />
			<SwitchField
				inputRef={(node: HTMLElement | null) => {
					callbackResolved.push(node);
				}}
				label="Callback"
				name="callback"
				value="yes"
			/>
		</form>,
	);
	const input = switchInput('Notifications');
	const form = page.getByTestId('form').element();
	if (!(form instanceof HTMLFormElement)) throw new Error('Expected a form.');

	expect(ref.current?.tagName).toBe('DIV');
	expect(ref.current?.contains(input)).toBe(true);
	expect(inputRef.current).toBe(input);
	expect(callbackResolved.at(-1)).toBe(switchInput('Callback'));
	expect(new FormData(form).get('callback')).toBe(null);

	await userEvent.click(page.getByText('Callback', { exact: true }));

	expect(new FormData(form).get('callback')).toBe('yes');
});

test('SwitchField renders the track before its label, inside the clickable label', async () => {
	render(<SwitchField label="Notifications" />);
	const input = switchInput('Notifications');

	expect(controlFor(input).nextSibling?.textContent).toBe('Notifications');

	await userEvent.click(page.getByText('Notifications'));

	expect(input).toBeChecked();
});

test('SwitchField renders Luke UI typography inside its label', () => {
	render(
		<SwitchField
			label={
				<>
					Enable <Strong>notifications</Strong>
				</>
			}
		/>,
	);

	expect(switchInput('Enable notifications')).toBeInTheDocument();
});

test('a disabled or read-only SwitchField keeps its selection', async () => {
	const changes: Array<boolean> = [];
	render(
		<>
			<SwitchField isDisabled label="Disabled" onChange={(value) => changes.push(value)} />
			<SwitchField isReadOnly label="Read only" onChange={(value) => changes.push(value)} />
		</>,
	);

	expect(switchInput('Disabled')).toBeDisabled();

	await userEvent.click(page.getByText('Read only'));

	expect(switchInput('Read only')).not.toBeChecked();
	expect(changes).toEqual([]);
});

// Required markers are hidden from assistive technology, so the name does not include them.
test('a required SwitchField marks its label with its necessityIndicator', () => {
	render(
		<>
			<SwitchField isRequired label="Switch asterisk" />
			<SwitchField isRequired label="Switch words" necessityIndicator="required-label" />
			<SwitchField label="Optional" />
		</>,
	);
	const asterisk = switchInput('Switch asterisk');
	const words = switchInput('Switch words');
	const optional = switchInput('Optional');

	expect(asterisk).toBeRequired();
	expect(labelFor(asterisk).textContent).toBe('Switch asterisk\u00A0*');
	expect(words).toBeRequired();
	expect(labelFor(words).textContent).toBe('Switch words\u00A0(required)');
	expect(optional).not.toBeRequired();
	expect(labelFor(optional).textContent).toBe('Optional');
});

test('an errorMessage marks the switch invalid and shows the error under the label', () => {
	render(<SwitchField errorMessage="Turn this on to continue." label="Notifications" />);
	const input = switchInput('Notifications');
	const error = page.getByText('Turn this on to continue.').element();

	expect(input).toHaveAttribute('aria-invalid', 'true');
	expect(getDescribedText(input)).toBe('Turn this on to continue.');
	expect(error.getBoundingClientRect().top).toBeGreaterThanOrEqual(
		labelFor(input).getBoundingClientRect().bottom,
	);
});

test('an empty errorMessage leaves the switch valid', () => {
	render(<SwitchField errorMessage="" label="Notifications" />);

	expect(switchInput('Notifications')).not.toHaveAttribute('aria-invalid');
});

test('a required SwitchField shows its native validation message after a failed submit', async () => {
	render(
		<form>
			<SwitchField isRequired label="Notifications" name="notifications" />
			<button type="submit">Submit</button>
		</form>,
	);
	const input = switchInput('Notifications');

	await userEvent.click(page.getByRole('button', { name: 'Submit' }));

	await expect.poll(() => input.getAttribute('aria-invalid')).toBe('true');
	await expect.poll(() => getDescribedText(input).length).toBeGreaterThan(0);
});

test('SwitchField runs a validate function', async () => {
	render(
		<form>
			<SwitchField
				label="Notifications"
				validate={(isSelected) => (isSelected ? null : 'Turn this on to continue.')}
			/>
			<button type="submit">Submit</button>
		</form>,
	);
	const input = switchInput('Notifications');

	await userEvent.click(page.getByRole('button', { name: 'Submit' }));

	await expect.poll(() => getDescribedText(input)).toBe('Turn this on to continue.');
});

// The error hangs at the label's inline edge, not under the track.
test('the SwitchField error text starts at the label text', () => {
	const errorMessage =
		'Turn this on to continue. This message wraps onto a second line to check its alignment.';
	const { container } = render(
		<Stack width="16rem">
			<SwitchField errorMessage={errorMessage} label="Notifications" />
		</Stack>,
	);

	const measurement = measureFieldError(page.getByText(errorMessage).element());
	const labelStart = getTextStart(container, 'Notifications');

	expect(measurement.firstLineStart).toBeCloseTo(labelStart, 0);
	expect(measurement.secondLineStart).toBeCloseTo(labelStart, 0);
});

test('the SwitchField scene has no axe violations', async () => {
	const { container } = render(
		<>
			<SwitchScene />
			<SwitchField isRequired label="Required" necessityIndicator="required-label" />
		</>,
	);

	await expectNoAxeViolations(container);
});

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(<SwitchScene />, { appearance });
		await captureVisualAppearance(locator, 'switch-field/kitchen-sink', appearance);
	}
});

// `border.danger.strong` carries the 3:1 control-boundary guarantee. Off invalid hover/pressed
// share one rule, but on invalid keeps separate hover and pressed selectors — cover each path.
for (const isSelected of [false, true]) {
	for (const state of ['data-hovered', 'data-pressed'] as const) {
		test(`an invalid ${isSelected ? 'on' : 'off'} switch keeps the guaranteed border with ${state}`, () => {
			render(<SwitchField defaultSelected={isSelected} errorMessage="Required" label="Accept" />);
			const input = switchInput('Accept');
			const label = labelFor(input);
			const track = controlFor(input);
			track.style.transition = 'none';
			label.setAttribute(state, 'true');

			expect(getComputedStyle(track).borderTopColor).toBe(
				resolvedBorderColor(label, 'var(--luke-color-border-danger-strong)'),
			);
		});
	}
}

// An enabled switch needs the `Highlight` fill behind its `HighlightText` thumb in every state.
// `Canvas` would hide the thumb. A disabled switch takes `Canvas`, even when it is also invalid.
test('an on switch keeps its system fill in forced colours', async () => {
	await emulateForcedColors('active');

	try {
		render(
			<>
				<SwitchField defaultSelected label="Hover" />
				<SwitchField defaultSelected label="Pressed" />
				<SwitchField defaultSelected errorMessage="Required" isDisabled label="Disabled invalid" />
			</>,
		);
		for (const [name, state, fill] of [
			['Hover', 'data-hovered', 'Highlight'],
			['Pressed', 'data-pressed', 'Highlight'],
			['Disabled invalid', null, 'Canvas'],
		] as const) {
			const input = switchInput(name);
			const label = labelFor(input);
			const track = controlFor(input);
			track.style.transition = 'none';
			if (state != null) label.setAttribute(state, 'true');

			expect(getComputedStyle(track).backgroundColor, `${name} track`).toBe(
				resolvedBorderColor(label, fill),
			);
		}
	} finally {
		await emulateForcedColors('none');
	}
});

// Pressing stretches the thumb instead of recolouring it. Off stretches forward; on also pulls the
// travel margin back so the stretch points toward the off side.
test('pressing an off switch stretches its thumb until release', async () => {
	render(<SwitchField label="Notify" />);
	const input = switchInput('Notify');
	const thumb = controlFor(input).querySelector('span');
	if (!(thumb instanceof HTMLElement)) throw new Error('Expected the switch thumb.');
	thumb.style.transition = 'none';
	const restingWidth = thumb.getBoundingClientRect().width;

	input.focus();
	await userEvent.keyboard('[Space>]');
	await expect.element(labelFor(input)).toHaveAttribute('data-pressed', 'true');

	expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth);

	await userEvent.keyboard('[/Space]');
	await expect.element(labelFor(input)).not.toHaveAttribute('data-pressed');

	expect(thumb.getBoundingClientRect().width).toBe(restingWidth);
});

test('pressing an on switch stretches its thumb toward the off side until release', async () => {
	render(<SwitchField defaultSelected label="Notify" />);
	const input = switchInput('Notify');
	const thumb = controlFor(input).querySelector('span');
	if (!(thumb instanceof HTMLElement)) throw new Error('Expected the switch thumb.');
	thumb.style.transition = 'none';
	const restingWidth = thumb.getBoundingClientRect().width;
	const restingStart = thumb.getBoundingClientRect().left;

	input.focus();
	await userEvent.keyboard('[Space>]');
	await expect.element(labelFor(input)).toHaveAttribute('data-pressed', 'true');

	expect(thumb.getBoundingClientRect().width).toBeGreaterThan(restingWidth);
	expect(thumb.getBoundingClientRect().left).toBeLessThan(restingStart);

	await userEvent.keyboard('[/Space]');
	await expect.element(labelFor(input)).not.toHaveAttribute('data-pressed');

	expect(thumb.getBoundingClientRect().width).toBe(restingWidth);
});

// Regression: rest, hover, and pressed must stay distinct without materials, which the flat fixture
// removes. Hover recolours the track. Pressed recolours an on track and stretches the thumb, which
// keeps its guaranteed colour. Off, the stretch alone tells pressed from hover.
test('rest, hover, and pressed stay distinct without materials', { tags: ['visual'] }, async () => {
	for (const appearance of flatAppearances) {
		const { locator } = render(
			<Stack>
				{(['rest', 'hover', 'pressed'] as const).flatMap((state) => [
					<SwitchField key={`off-${state}`} label={`Off, ${state}`} />,
					<SwitchField defaultSelected key={`on-${state}`} label={`On, ${state}`} />,
				])}
			</Stack>,
			{ appearance },
		);
		for (const state of ['hover', 'pressed'] as const) {
			for (const name of [`Off, ${state}`, `On, ${state}`]) {
				const label = locator.getByRole('switch', { name }).element().closest('label');
				label?.setAttribute(state === 'hover' ? 'data-hovered' : 'data-pressed', 'true');
			}
		}
		await captureVisualAppearance(locator, 'switch-field/interaction-states', appearance);
	}
});

test('necessity markers', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator } = render(
			<Stack>
				<SwitchField isRequired label="Enable notifications" name="icon" />
				<SwitchField
					isRequired
					label="Enable notifications"
					name="label"
					necessityIndicator="required-label"
				/>
				<SwitchField
					isDisabled
					isRequired
					label="Enable notifications"
					name="disabled-required"
					necessityIndicator="required-label"
				/>
				<SwitchField
					isDisabled
					label="Enable notifications"
					name="disabled-optional"
					necessityIndicator="optional-label"
				/>
				<SwitchField
					errorMessage="Turn this on to continue."
					isRequired
					label="Enable notifications"
					name="invalid"
				/>
				<SwitchField
					isRequired
					label="This required label wraps onto a second line so the marker sits after its last word."
					name="wrapping"
				/>
			</Stack>,
			{ appearance },
		);
		await captureVisualAppearance(locator, 'switch-field/necessity-markers', appearance);
	}
});

test('keyboard focus ring', { tags: ['visual'] }, async () => {
	const { locator } = render(<SwitchField label="Focus me" />);
	await focusViaKeyboard(page.getByRole('switch', { name: 'Focus me' }));
	await captureVisual(locator, 'switch-field/focus-visible');
});

test('forced-colors resting', { tags: ['visual'] }, async () => {
	await emulateForcedColors('active');

	try {
		const { locator } = render(
			<Stack>
				<SwitchField label="Off" name="off" />
				<SwitchField defaultSelected label="On" name="on" />
				<SwitchField defaultSelected isDisabled label="Disabled" name="disabled" />
				<SwitchField errorMessage="Turn this on to continue." label="Invalid" name="invalid" />
				<SwitchField
					defaultSelected
					errorMessage="Choose another setting."
					label="Invalid on"
					name="invalid-on"
				/>
			</Stack>,
		);
		await captureVisual(locator, 'switch-field/forced-colors-resting');
	} finally {
		await emulateForcedColors('none');
	}
});

/** Resolves a colour the way the browser would for a border, in the same theme scope. */
function resolvedBorderColor(scope: Element, color: string): string {
	const probe = scope.appendChild(document.createElement('span'));
	probe.style.borderTop = `1px solid ${color}`;
	const resolved = getComputedStyle(probe).borderTopColor;
	probe.remove();
	return resolved;
}
