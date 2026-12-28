import { vars } from '@luke-ui/react/theme';
import { style } from '../styles/layered-style.js';

/** React Aria sets the maximum block size that fits the viewport. */
export const popover = style({
	maxInlineSize: `min(20rem, calc(100vw - ${vars.space['24']}))`,
	overflowY: 'auto',
});

/** Keeps a label that wraps clear of the item's edges. */
export const item = style({
	paddingBlock: vars.space['4'],
});

export const separator = style({
	backgroundColor: vars.color.border.decorative,
	blockSize: vars.borderWidth.thin,
	border: 0,
	flexShrink: 0,
	marginBlock: vars.space['4'],
});
