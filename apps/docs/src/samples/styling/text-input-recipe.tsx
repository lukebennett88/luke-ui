import { textInputRecipe } from '@luke-ui/react/primitives/text-input';

export function ExampleInput() {
	return <input aria-label="Example input" className={textInputRecipe({ size: 'medium' })} />;
}
