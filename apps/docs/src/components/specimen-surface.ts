import { vars } from '@luke-ui/react/theme';

/**
 * The stage's hairlines, in the frame's border token. The fill is not here: the stage is a `Box`
 * with `backgroundColor="surface.subdued"`, so the components inside read it as their managed
 * surface. A raw `backgroundColor` paints the same grey but tells them nothing.
 */
export const specimenStage = {
	borderBlock: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
} as const;
