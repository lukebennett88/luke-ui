import { Icon } from '@luke-ui/react/icon';
import {
	ComboboxControl,
	ComboboxInput,
	ComboboxItem,
	ComboboxListBox,
	ComboboxPopover,
	ComboboxRoot,
	ComboboxTrigger,
} from '@luke-ui/react/primitives/combobox';

const countries = [
	{ id: 'au', label: 'Australia' },
	{ id: 'nz', label: 'New Zealand' },
];

export function CountryCombobox() {
	return (
		<ComboboxRoot defaultItems={countries} aria-label="Country">
			<ComboboxControl>
				<ComboboxInput />
				<ComboboxTrigger aria-label="Toggle options">
					<Icon name="chevronDown" />
				</ComboboxTrigger>
			</ComboboxControl>
			<ComboboxPopover>
				<ComboboxListBox<{ id: string; label: string }>>
					{(item) => <ComboboxItem>{item.label}</ComboboxItem>}
				</ComboboxListBox>
			</ComboboxPopover>
		</ComboboxRoot>
	);
}
