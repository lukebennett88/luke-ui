import type { JSX, Ref } from 'react';
import { Group as RacGroup } from 'react-aria-components/Group';
import type { GroupProps as RacGroupProps } from 'react-aria-components/Group';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import type { DistributiveOmit } from '../../types/distributive-omit.js';
import type { Prettify } from '../../types/prettify.js';
import { useComboboxPresentation } from './presentation-context.js';
import type { ComboboxSize } from './root.js';
import { useComboboxSize } from './size-context.js';
import { comboboxRecipe } from './styles.css.js';

type _ComboboxControlOmit = DistributiveOmit<RacGroupProps, 'className' | 'render'>;
interface _ComboboxControlProps extends _ComboboxControlOmit {
	className?: RacGroupProps['className'];
	/** Forwarded to the control's group element. */
	ref?: Ref<HTMLDivElement>;
	size?: ComboboxSize;
}

/** Props for `ComboboxControl`. */
export type ComboboxControlProps = Prettify<_ComboboxControlProps>;

/**
 * Visual chrome around a `ComboboxInput` and its buttons, or around a `ComboboxTrayTrigger`. Inside
 * a `ComboboxTray`, it renders as an inset search bar. It reads invalid state from the combobox and
 * takes a danger border.
 */
export function ComboboxControl(props: ComboboxControlProps): JSX.Element {
	const { size: sizeProp, ...groupProps } = props;
	const presentation = useComboboxPresentation();
	const size = useComboboxSize(sizeProp);

	// Same icon size as `TextInputControl`, including icons a caller puts in the control.
	return (
		<RacGroup
			{...groupProps}
			className={composeRenderProps(groupProps.className, (className) => {
				return comboboxRecipe({ presentation, size }).control({ className });
			})}
		/>
	);
}
