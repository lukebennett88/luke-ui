import { vars } from '@luke-ui/react/theme';

/**
 * The stage's hairlines. Paint its fill with `Box backgroundColor="surface.subdued"`, not a raw
 * colour, so the components inside read it as their managed surface.
 */
export const specimenStage = {
	borderBlock: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
} as const;
