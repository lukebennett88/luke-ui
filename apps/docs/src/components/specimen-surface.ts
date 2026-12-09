import { vars } from '@luke-ui/react/theme';

/**
 * The example stage's hairlines, in the frame's own border token, dividing it from the header above
 * and the code below. The fill is not here. The stage is a `Box` with
 * `backgroundColor="surface.subdued"`, so the components inside read it as their managed surface.
 * A raw `backgroundColor` paints the same grey but tells them nothing, and a low Button falls back
 * to the page surface. A recess, as an inset shadow draws, reads as a dark band at the edges and at
 * the header's corner, so the stage separates by fill and line instead.
 */
export const specimenStage = {
	borderBlock: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
} as const;
