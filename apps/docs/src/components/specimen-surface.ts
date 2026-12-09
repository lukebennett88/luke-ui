import { vars } from '@luke-ui/react/theme';

/**
 * The surface a component specimen sits on: the theme's subdued surface, a quiet tint every
 * control is contrast-checked against, recessed with the theme's inset shadow where it has one.
 * Tokens only, so the stage follows the theme and colour mode, and text on it stays plain.
 */
export const specimenSurface = {
	backgroundColor: vars.color.background.surface.subdued,
	boxShadow: vars.shadow.inset,
} as const;

/**
 * The example stage: the same subdued surface as a flat fill, divided from the header above and the
 * code below by hairlines in the frame's own border token. A recess, as `specimenSurface` draws,
 * reads as a dark band at the edges and at the header's corner, so the stage separates by fill and
 * line instead.
 */
export const specimenStage = {
	backgroundColor: vars.color.background.surface.subdued,
	borderBlock: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
} as const;
