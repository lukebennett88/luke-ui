import type { CustomIconProps } from '@luke-ui/react/icon';
import { cx } from '@luke-ui/react/utils';
import type { ComponentType } from 'react';
import { Label } from 'react-aria-components/Label';
import { Radio, RadioGroup } from 'react-aria-components/RadioGroup';
import * as styles from './segmented-choice.css.js';

interface SegmentedChoiceOption<Value extends string> {
	icon?: ComponentType<CustomIconProps>;
	label: string;
	value: Value;
}

interface SegmentedChoiceProps<Value extends string> {
	className?: string;
	/** The visible name of the choice. */
	label: string;
	onChange: (value: Value) => void;
	options: ReadonlyArray<SegmentedChoiceOption<Value>>;
	value: Value;
}

/**
 * One choice from a few, laid out as a row of labelled segments. It is a radio group, so assistive
 * technology announces its name and the selected option, and the arrow keys move the selection.
 */
export function SegmentedChoice<Value extends string>({
	className,
	label,
	onChange,
	options,
	value,
}: SegmentedChoiceProps<Value>) {
	return (
		<RadioGroup
			className={cx(styles.group, className)}
			onChange={(next) => onChange(next as Value)}
			orientation="horizontal"
			value={value}
		>
			<Label className={styles.label}>{label}</Label>
			<div className={styles.track}>
				{options.map(({ icon: OptionIcon, label: optionLabel, value: optionValue }) => (
					<Radio className={styles.segment} key={optionValue} value={optionValue}>
						{OptionIcon ? <OptionIcon size="xsmall" /> : null}
						{optionLabel}
					</Radio>
				))}
			</div>
		</RadioGroup>
	);
}
