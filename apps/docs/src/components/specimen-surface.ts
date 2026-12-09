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
