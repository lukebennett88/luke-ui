import { createIcon } from '@luke-ui/react/icon';

/**
 * Three bars, for the site menu button. Drawn on the Luke UI icon grid (24 viewBox, 1.5 stroke,
 * round caps), but kept local to the docs app because `@luke-ui/react`'s icon set holds glyphs its
 * own components use.
 */
export const MenuIcon = createIcon({
	path: (
		<path
			d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth={1.5}
		/>
	),
});
