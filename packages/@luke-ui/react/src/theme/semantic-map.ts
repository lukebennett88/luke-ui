/**
 * The one default semantic colour mapping. `mapSemanticColors` aliases every generated colour
 * contract leaf onto a private scale family's step, a generated surface, or a generated interaction
 * state. Resting role colours are a lookup. Solid hover and pressed colours are the family's
 * lightness-stepped states. Foreground hover and pressed colours mix their rest colour toward
 * `foreground.primary` at fixed strengths. The map never distorts a family or surface to make a leaf
 * fit.
 *
 * The role list it keys off comes from `contrast-policy.ts`, which `build-theme.ts`'s validation
 * matrix reads too, so a role can never be emitted here without being gated there. Values are
 * formatted with `formatOklch`, the representation the pipeline emits, so the result drops straight
 * into the mode value record `buildModeColors` produces.
 */

import { formatOklch } from './color.js';
import type { Oklch } from './color.js';
import type { ModePath } from './contract.js';
import { SEMANTIC_ROLES } from './contrast-policy.js';
import type { ControlBorderStates } from './control-border.js';
import { pathEntry, pathRecord } from './path-record.js';
import {
	FAMILY_RUNG,
	INTERACTION_HOVER_STRENGTH,
	INTERACTION_PRESSED_STRENGTH,
	mixInteractionState,
} from './scale.js';
import type { FamilyRole, ScaleFamily } from './scale.js';
import type { GeneratedSurfaces } from './surfaces.js';

/** Every generated colour contract leaf's CSS value, keyed by its dotted path. */
export type SemanticColorValues = {
	[Path in Extract<ModePath, `color.${string}`>]: string;
};

type RoleColorPath = Extract<
	keyof SemanticColorValues,
	| `color.background.${FamilyRole}.${string}`
	| `color.foreground.${FamilyRole}.${string}`
	| `color.border.${FamilyRole}.${string}`
>;

type FunctionalColorValues = {
	[Path in Exclude<keyof SemanticColorValues, RoleColorPath>]: string;
};

/** The inputs to {@link mapSemanticColors}. */
interface MapSemanticColorsRequest {
	/**
	 * `color.background.backdrop`'s authored value, passed through verbatim (it may carry an alpha
	 * channel).
	 */
	backdrop: string;
	/**
	 * `color.border.control.{rest,hover,pressed}`, solved by `solveControlBorder` and passed through
	 * as is.
	 */
	controlBorder: ControlBorderStates;
	/**
	 * Each role's `color.border.<role>.strong`, solved by `solveStrongBorder` and passed through as
	 * is.
	 */
	strongBorders: Record<FamilyRole, Oklch>;
	/** `color.foreground.placeholder`, solved by `solvePlaceholderForeground` and passed as is. */
	placeholder: Oklch;
	/** The generated scale family for each role, already mode-resolved. */
	families: Record<FamilyRole, ScaleFamily>;
	/** The resolved keyboard-focus source colour. */
	focus: Oklch;
	/** The three surfaces, already mode-resolved. */
	surfaces: GeneratedSurfaces;
}

/**
 * Resolves every colour contract leaf onto the private families and surfaces, per the locked
 * semantic mapping table. `families` and `surfaces` are already mode-resolved. `backdrop` passes
 * through verbatim. `focus` is the resolved keyboard-focus source colour. Neutral
 * {@link FAMILY_RUNG.textPrimary} becomes `foreground.primary` and is the colour hover and pressed
 * states mix toward.
 */
export function mapSemanticColors(request: MapSemanticColorsRequest): SemanticColorValues {
	return {
		...mapFunctionalColors(request),
		...mapRoleColorValues(request.families, request.strongBorders),
	};
}

function mapFunctionalColors(request: MapSemanticColorsRequest): FunctionalColorValues {
	const { families, surfaces, backdrop, focus, controlBorder, placeholder } = request;
	const neutral = families.neutral;
	return {
		'color.background.surface.base': formatOklch(surfaces.base),
		'color.background.surface.subdued': formatOklch(surfaces.subdued),
		'color.background.surface.raised': formatOklch(surfaces.raised),
		'color.background.backdrop': backdrop,
		'color.background.skeleton': formatOklch(neutral[FAMILY_RUNG.muted]),
		'color.foreground.primary': formatOklch(neutral[FAMILY_RUNG.textPrimary]),
		'color.foreground.secondary': formatOklch(neutral[FAMILY_RUNG.foreground]),
		'color.foreground.disabled': formatOklch(neutral[FAMILY_RUNG.muted]),
		'color.foreground.placeholder': formatOklch(placeholder),
		'color.border.decorative': formatOklch(neutral[FAMILY_RUNG.decorative]),
		'color.border.control.rest': formatOklch(controlBorder.rest),
		'color.border.control.hover': formatOklch(controlBorder.hover),
		'color.border.control.pressed': formatOklch(controlBorder.pressed),
		'color.focus': formatOklch(focus),
	};
}

function mapRoleColorValues(
	families: Record<FamilyRole, ScaleFamily>,
	strongBorders: Record<FamilyRole, Oklch>,
): {
	[Path in RoleColorPath]: string;
} {
	const textPrimary = families.neutral[FAMILY_RUNG.textPrimary];
	return pathRecord(
		SEMANTIC_ROLES.flatMap((role) => {
			const family = families[role];
			const subtle = formatOklch(family[FAMILY_RUNG.subtle]);
			const solid = {
				rest: formatOklch(family[FAMILY_RUNG.solid]),
				hover: formatOklch(family.solidHover),
				pressed: formatOklch(family.solidPressed),
			};
			const foreground = interactionStates(family[FAMILY_RUNG.foreground], textPrimary);
			return [
				pathEntry(`color.background.${role}.subtle`, subtle),
				pathEntry(`color.background.${role}.solid.rest`, solid.rest),
				pathEntry(`color.background.${role}.solid.hover`, solid.hover),
				pathEntry(`color.background.${role}.solid.pressed`, solid.pressed),
				pathEntry(`color.foreground.${role}.rest`, foreground.rest),
				pathEntry(`color.foreground.${role}.hover`, foreground.hover),
				pathEntry(`color.foreground.${role}.pressed`, foreground.pressed),
				pathEntry(`color.foreground.${role}.onSolid`, formatOklch(family.contrast)),
				pathEntry(`color.border.${role}.strong`, formatOklch(strongBorders[role])),
			];
		}),
	);
}

function interactionStates(rest: Oklch, toward: Oklch) {
	return {
		rest: formatOklch(rest),
		hover: formatOklch(mixInteractionState(rest, toward, INTERACTION_HOVER_STRENGTH)),
		pressed: formatOklch(mixInteractionState(rest, toward, INTERACTION_PRESSED_STRENGTH)),
	};
}
