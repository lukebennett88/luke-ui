import { buttonRecipe } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import type { CustomIconProps } from '@luke-ui/react/icon';
import { useId } from 'react';
import type { ComponentProps, ComponentType, PropsWithChildren, ReactNode } from 'react';
import type { Selection } from 'react-aria-components/GridList';
import { ToggleButton } from 'react-aria-components/ToggleButton';
import { ToggleButtonGroup } from 'react-aria-components/ToggleButtonGroup';

type IconToggleItem<Value extends string> = {
	icon: ComponentType<CustomIconProps>;
	label: string;
	value: Value;
};

type IconToggleButtonGroupProps<Value extends string> = {
	/** Read by assistive technology after the label. */
	description?: string;
	label: string;
	onChange: (value: Value) => void;
	options: ReadonlyArray<IconToggleItem<Value>>;
	value: Value;
};

type TextToggleItem<Value extends string> = {
	label: string;
	value: Value;
};

type TextToggleButtonGroupProps<Value extends string> = {
	label: string;
	onChange: (value: Value) => void;
	options: ReadonlyArray<TextToggleItem<Value>>;
	value: Value;
};

/**
 * A round icon-only pill group for choices with well-known glyphs, such as a preview viewport.
 * One toggle is always selected, so pressing the selected toggle again changes nothing.
 */
export function IconToggleButtonGroup<Value extends string>({
	description,
	label,
	onChange,
	options,
	value,
}: IconToggleButtonGroupProps<Value>): ReactNode {
	return (
		<ToggleGroup
			description={description}
			label={label}
			onChange={onChange}
			options={options}
			value={value}
		>
			{options.map(({ icon: OptionIcon, label: optionLabel, value: optionValue }) => (
				<PillToggle ariaLabel={optionLabel} key={optionValue} value={optionValue}>
					<OptionIcon size="xsmall" />
				</PillToggle>
			))}
		</ToggleGroup>
	);
}

/**
 * A round pill group with visible text labels for choices without an established glyph, such as a
 * named theme identity. Matches `IconToggleButtonGroup` in height, radius, and focus treatment.
 */
export function TextToggleButtonGroup<Value extends string>({
	label,
	onChange,
	options,
	value,
}: TextToggleButtonGroupProps<Value>) {
	return (
		<ToggleGroup label={label} onChange={onChange} options={options} value={value}>
			{options.map((option) => (
				<PillToggle key={option.value} value={option.value}>
					{option.label}
				</PillToggle>
			))}
		</ToggleGroup>
	);
}

type ToggleGroupProps<Value extends string> = PropsWithChildren<{
	description?: string;
	label: string;
	onChange: (value: Value) => void;
	options: ReadonlyArray<{ value: Value }>;
	value: Value;
}>;

function ToggleGroup<Value extends string>({
	children,
	description,
	label,
	onChange,
	options,
	value,
}: ToggleGroupProps<Value>) {
	const descriptionId = useId();

	return (
		<Cluster
			flexWrap="nowrap"
			gap="space.8"
			renderRoot={(domProps) => (
				<ToggleButtonGroup
					{...domProps}
					aria-describedby={description ? descriptionId : undefined}
					aria-label={label}
					disallowEmptySelection
					onSelectionChange={toSelectionChangeHandler(options, onChange)}
					orientation="horizontal"
					selectedKeys={[value]}
					selectionMode="single"
				/>
			)}
		>
			{description ? (
				<span hidden id={descriptionId}>
					{description}
				</span>
			) : null}
			{children}
		</Cluster>
	);
}

type PillToggleProps = PropsWithChildren<{ ariaLabel?: string; value: string }>;

function PillToggle({ ariaLabel, children, value }: PillToggleProps) {
	return (
		<ToggleButton
			aria-label={ariaLabel}
			className={buttonRecipe({
				prominence: 'low',
				size: 'small',
				tone: 'neutral',
			})}
			id={value}
			render={renderToggleButton}
		>
			{children}
		</ToggleButton>
	);
}

type RenderToggleButton = ComponentProps<typeof ToggleButton>['render'];

/**
 * Keeps `data-pressed` set while selected, so the selected toggle reuses `buttonRecipe`'s pressed
 * styles. It is only a styling hook; `aria-pressed` comes from RAC's selection props.
 */
const renderToggleButton: RenderToggleButton = (domProps, state) => {
	return <button {...domProps} data-pressed={state.isPressed || state.isSelected || undefined} />;
};

function toSelectionChangeHandler<Value extends string>(
	options: ReadonlyArray<{ value: Value }>,
	onChange: (value: Value) => void,
) {
	return (selection: Selection) => {
		if (selection === 'all') return;

		const selectedKey = selection.values().next().value;
		if (selectedKey === undefined) return;
		const selectedOption = options.find((option) => option.value === selectedKey);
		if (!selectedOption) return;

		onChange(selectedOption.value);
	};
}
