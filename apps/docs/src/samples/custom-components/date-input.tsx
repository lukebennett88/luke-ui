import { textInputRecipe } from '@luke-ui/react/primitives/text-input';
import type { ComponentProps } from 'react';

type DateInputProps = Omit<ComponentProps<'input'>, 'type'>;

export function DateInput({ className, ...props }: DateInputProps) {
	return <input {...props} className={textInputRecipe({ className })} type="date" />;
}
