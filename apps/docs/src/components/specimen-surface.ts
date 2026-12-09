import { vars } from '@luke-ui/react/theme';

/**
 * The example stage: the theme's subdued surface as a flat fill, divided from the header above and the
 * code below by hairlines in the frame's own border token. A recess, as the inset shadow draws, reads
 * as a dark band at the edges and at the header's corner, so the stage separates by fill and line
 * instead.
 */
export const specimenStage = {
	backgroundColor: vars.color.background.surface.subdued,
	borderBlock: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
} as const;
