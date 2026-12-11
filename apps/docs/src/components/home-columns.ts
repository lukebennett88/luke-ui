import type { GridProps } from '@luke-ui/react/grid';

/**
 * The homepage's two columns. The hero, each fact, and the docs list share them, so the text on the
 * left and the cards, code, and list on the right each hold one edge down the page.
 */
export const HOME_COLUMNS = {
	columns: { initial: 1, bp1024: 'minmax(0, 2fr) minmax(0, 3fr)' },
	gap: { initial: 'space.24', bp1024: 'space.64' },
} as const satisfies Pick<GridProps, 'columns' | 'gap'>;
