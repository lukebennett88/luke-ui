import { useObjectRef } from '@react-aria/utils';
import { useContext, useId } from 'react';
import type { JSX, ReactNode, Ref } from 'react';
import { ButtonContext, Button as RacButton } from 'react-aria-components/Button';
import type { ButtonProps as RacButtonProps } from 'react-aria-components/Button';
import { ComboBoxStateContext, ComboBoxValue } from 'react-aria-components/ComboBox';
import { InputContext } from 'react-aria-components/Input';
import { LabelContext } from 'react-aria-components/Label';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { useSlottedContext } from 'react-aria-components/slots';
import { cx } from '../../../shared/utils/utils.js';
import type { DistributiveOmit } from '../../types/distributive-omit.js';
import type { Prettify } from '../../types/prettify.js';
import type { ComboboxSize } from './root.js';
import { useComboboxSize } from './size-context.js';
import { comboboxRecipe } from './styles.css.js';
import { ComboboxTraySubmission } from './tray-submission.js';
import { ComboboxTrayValidation } from './tray-validation.js';

type _ComboboxTrayTriggerOmit = DistributiveOmit<
	RacButtonProps,
	'aria-expanded' | 'aria-haspopup' | 'children' | 'className' | 'render' | 'slot'
>;

interface _ComboboxTrayTriggerProps extends _ComboboxTrayTriggerOmit {
	/** Trailing content rendered after the selected value, typically a chevron icon. */
	children?: ReactNode;
	className?: RacButtonProps['className'];
	/** Text shown while nothing is selected. */
	placeholder?: string;
	/** Forwarded to the underlying trigger `<button>`. */
	ref?: Ref<HTMLButtonElement>;
	size?: ComboboxSize;
}

export type ComboboxTrayTriggerProps = Prettify<_ComboboxTrayTriggerProps>;

/**
 * Shows the selected value and opens a sibling `ComboboxTray`. While the tray is closed, also
 * renders the hidden validation and submission inputs.
 */
export function ComboboxTrayTrigger(props: ComboboxTrayTriggerProps): JSX.Element | null {
	const { children, isDisabled, placeholder, ref, size: sizeProp, ...buttonProps } = props;
	const size = useComboboxSize(sizeProp);
	const labelContext = useSlottedContext(LabelContext);
	const inputContext = useSlottedContext(InputContext);
	const buttonContext = useSlottedContext(ButtonContext);
	const state = useContext(ComboBoxStateContext);
	const generatedId = useId();
	const triggerId = buttonProps.id ?? generatedId;
	const valueId = useId();
	const triggerRef = useObjectRef(ref);

	if (state == null) return null;

	// `ButtonContext.isDisabled` already includes the read-only state.
	const resolvedIsDisabled = isDisabled === true || buttonContext?.isDisabled === true;

	const { ariaLabel, ariaLabelledBy } = (() => {
		if (buttonProps['aria-labelledby'] != null) {
			return { ariaLabel: undefined, ariaLabelledBy: buttonProps['aria-labelledby'] };
		}
		if (buttonProps['aria-label'] != null) {
			return { ariaLabel: buttonProps['aria-label'], ariaLabelledBy: undefined };
		}
		// The input is not rendered while the tray is closed, so the trigger takes over the name and
		// description that the root gives it.
		const rootLabelledBy = labelContext?.id ?? inputContext?.['aria-labelledby'];
		if (rootLabelledBy != null) {
			return { ariaLabel: undefined, ariaLabelledBy: cx(rootLabelledBy, valueId) };
		}
		const rootLabel = labelContext?.['aria-label'] ?? inputContext?.['aria-label'];
		return {
			ariaLabel: rootLabel,
			ariaLabelledBy: rootLabel == null ? undefined : cx(triggerId, valueId),
		};
	})();

	return (
		<>
			<RacButton
				{...buttonProps}
				aria-describedby={buttonProps['aria-describedby'] ?? inputContext?.['aria-describedby']}
				aria-expanded={state.isOpen}
				aria-haspopup="dialog"
				aria-label={ariaLabel}
				aria-labelledby={ariaLabelledBy}
				className={composeRenderProps(buttonProps.className, (className) => {
					return comboboxRecipe({ size }).trayTrigger({ className });
				})}
				id={triggerId}
				isDisabled={resolvedIsDisabled}
				onPress={(event) => {
					if (resolvedIsDisabled) return;

					state.open(null, 'manual');
					buttonProps.onPress?.(event);
				}}
				ref={triggerRef}
				// Opt out of the ComboBox button slot so this does not also toggle the popover.
				slot={null}
			>
				<ComboBoxValue
					className={comboboxRecipe().trayValue()}
					id={valueId}
					placeholder={placeholder}
				/>
				{children}
			</RacButton>
			<ComboboxTraySubmission />
			<ComboboxTrayValidation triggerRef={triggerRef} />
		</>
	);
}
