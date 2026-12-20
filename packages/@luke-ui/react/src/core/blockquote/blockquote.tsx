import { Text } from '../text/text.js';
import type { TextElementProps } from '../text/text.js';
import type { DistributiveOmit } from '../types/distributive-omit.js';
import type { Prettify } from '../types/prettify.js';
import { blockquoteRecipe } from './recipe.css.js';

// Blockquote always renders `<blockquote>`; it does not expose root replacement.
type _BlockquoteProps = DistributiveOmit<
	TextElementProps,
	'color' | 'elementType' | 'typography'
> & {
	/**
	 * Applies a complete typography style: family, size, weight, line height, letter spacing, and
	 * trim.
	 * @default 'lead'
	 */
	typography?: TextElementProps['typography'];
};

/** Props for the `Blockquote` component. */
export type BlockquoteProps = Prettify<_BlockquoteProps>;

/**
 * Block-level quotation from another source, rendered as `<blockquote>`.
 * Sets its text at the `lead` type style unless `typography` says otherwise, and accepts the
 * semantic font-weight props.
 */
export function Blockquote(props: BlockquoteProps) {
	const { children, className, typography = 'lead', ...textProps } = props;
	return (
		<Text
			{...textProps}
			className={blockquoteRecipe({ className })}
			elementType="blockquote"
			typography={typography}
		>
			{children}
		</Text>
	);
}
