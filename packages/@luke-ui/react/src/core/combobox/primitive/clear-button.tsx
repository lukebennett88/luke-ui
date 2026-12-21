import { useContext } from 'react';
import type { JSX } from 'react';
import { ComboBoxStateContext, Button as RacButton } from 'react-aria-components/ComboBox';
import type { ButtonProps as RacButtonProps } from 'react-aria-components/ComboBox';
import { InputContext } from 'react-aria-components/Input';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { useSlottedContext } from 'react-aria-components/slots';
import type { DistributiveOmit } from '../../types/distributive-omit.js';
import type { Prettify } from '../../types/prettify.js';
import { useComboboxPresentation } from './presentation-context.js';
import type { ComboboxSize } from './root.js';
import { useComboboxSize } from './size-context.js';
import { comboboxRecipe } from './styles.css.js';

type _ComboboxClearButtonOmit = DistributiveOmit<RacButtonProps, 'className' | 'render' | 'slot'>;
interface _ComboboxClearButtonProps extends _ComboboxClearButtonOmit {
	className?: RacButtonProps['className'];
	size?: ComboboxSize;
}

/** Props for the combobox clear button. */
export type ComboboxClearButtonProps = Prettify<_ComboboxClearButtonProps>;

/**
 * Clears the selection and the input value, then returns focus to the input. Hidden when nothing is
 * selected on desktop, or when the tray search is empty.
 */
export function ComboboxClearButton(props: ComboboxClearButtonProps): JSX.Element | null {
	const { size: sizeProp, ...buttonProps } = props;
	const presentation = useComboboxPresentation();
	const size = useComboboxSize(sizeProp);
	const state = useContext(ComboBoxStateContext);
	const inputRef = useSlottedContext(InputContext)?.ref;

	if (state == null) return null;

	// In a tray, hide when the search is empty. On desktop, hide when nothing is selected. Always
	// clear both: emptying a controlled input alone does not clear the selection.
	const isEmpty: boolean = (() => {
		if (presentation === 'tray') return state.inputValue === '';
		if (Array.isArray(state.value)) return state.value.length === 0;
		return state.value == null;
	})();

	if (isEmpty) return null;

	return (
		<RacButton
			{...buttonProps}
			className={composeRenderProps(buttonProps.className, (className) => {
				return comboboxRecipe({ size }).clearButton({ className });
			})}
			onPress={(event) => {
				state.setValue(Array.isArray(state.value) ? [] : null);
				state.setInputValue('');
				// The button unmounts once nothing is left to clear, so focus would fall to the page. Like
				// any focus on the input, this opens the list under `menuTrigger="focus"`.
				if (inputRef && 'current' in inputRef) inputRef.current?.focus();
				buttonProps.onPress?.(event);
			}}
			// Opt out of the ComboBox button slot so this does not toggle the popover.
			slot={null}
		/>
	);
}
