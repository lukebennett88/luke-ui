import { breakpoints, vars } from '@luke-ui/react/theme';

/**
 * Style pieces the app's stylesheets repeat. They are plain objects for Vanilla Extract's `style`,
 * kept out of a `.css.ts` module so a function export loads anywhere.
 */

/** The phone layout: the root container narrower than the tablet breakpoint. */
export const PHONE = `(inline-size < ${breakpoints.bp768}px)`;

/**
 * An example's corner radius: the radius of the controls in its header plus the header's padding,
 * so the corners are concentric with them.
 */
export const SECTION_RADIUS = `calc(${vars.radius.control} + ${vars.space['8']})`;

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** The app's 2px focus ring, `offset` outside the element, or inside it when negative. */
export function focusRing(offset: string) {
	return { outline: `2px solid ${vars.color.focus}`, outlineOffset: offset } as const;
}
