import type { ComponentProps, JSX } from 'react';
import { fieldRecipe } from './recipe.css';

type FieldProps = ComponentProps<'div'>;

/** Simple wrapper used by field primitives. */
export function Field(props: FieldProps): JSX.Element {
	const { className, ...restProps } = props;

	return <div {...restProps} className={fieldRecipe().root({ className })} />;
}
