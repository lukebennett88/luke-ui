import { createGlobalVar, fallbackVar } from '@vanilla-extract/css';
import { typedEntries } from '../../shared/utils/utils.js';
import { vars } from '../../theme/contract.css.js';
import { SEMANTIC_ROLES } from '../../theme/contrast-policy.js';
import { focusContext } from './focus-ring.js';

type SemanticRole = (typeof SEMANTIC_ROLES)[number];

/** The readable primary and secondary colours, and one readable colour per semantic role. */
type ForegroundSlot = 'primary' | 'secondary' | SemanticRole;

const SOLID_STATES = ['rest', 'hover', 'pressed'] as const;
type SolidInteractionState = (typeof SOLID_STATES)[number];
type InteractionState = SolidInteractionState;

/**
 * A recognised opaque background: a standard surface, or a role's subtle or solid fill in one of
 * its interaction states.
 */
export type SurfaceBackground =
	| `surface.${keyof typeof vars.color.background.surface}`
	| `${SemanticRole}.subtle`
	| `${SemanticRole}.solid.${SolidInteractionState}`;

/** A background in its resting state, the only one `Box` offers. */
export type RestingSurfaceBackground = Exclude<
	SurfaceBackground,
	`${string}.hover` | `${string}.pressed`
>;

type SurfaceStyle = {
	backgroundColor: string;
	color: string;
	vars: Record<string, string>;
};

// The foreground a solid fill sets for its descendants. Standard surfaces and subtle fills use the
// global neutral hierarchy and keep each role's resting hue, so they reset these overrides and every
// read falls back to the theme token on the reading element. The names are global rather than
// hashed, like the Capsize trims, so tests that load the built stylesheet can read them.
const foregroundOverride = {
	primary: createGlobalVar('luke-internal-foreground-primary'),
	secondary: createGlobalVar('luke-internal-foreground-secondary'),
	tone: createGlobalVar('luke-internal-foreground-tone'),
};

// The surface's own fill in each interaction state, read by a low Button. Every surface sets its
// resting fill. A solid sets its own hover and pressed fills, and every other surface sets the
// shared tint.
export const surfaceFill = {
	rest: createGlobalVar('luke-internal-surface-fill-rest'),
	hover: createGlobalVar('luke-internal-surface-fill-hover'),
	pressed: createGlobalVar('luke-internal-surface-fill-pressed'),
};

// The control finish a low Button paints in a state. Only a role solid sets these, so a low Button
// over any other surface paints no finish, because a finish stacked with the translucent tint can
// break text contrast. The pressed finish stacks the recessed rung twice, so the cue survives on a
// dark solid.
export const surfaceFinish = {
	hover: createGlobalVar('luke-internal-surface-finish-hover'),
	pressed: createGlobalVar('luke-internal-surface-finish-pressed'),
};

// The shadow a low Button paints when pressed. A role solid stacks the inset rung three times, to
// strengthen the recess on a dark solid. Every other surface leaves it unset, so a low Button there
// paints the plain inset rung.
export const surfaceShadow = {
	pressed: createGlobalVar('luke-internal-surface-shadow-pressed'),
};

/**
 * The colour the nearest recognised surface establishes for `slot`. On a standard surface or any
 * subtle fill, the global neutral hierarchy and the role's hue in `state`. On a solid fill, that
 * role's on-solid colour, with every semantic role in every state resolving to on-solid.
 *
 * `state` applies to the semantic roles, for an interactive foreground such as a text action's
 * hover colour. The compiler gates every role's states against every subtle fill, so each stays
 * readable. Primary and secondary have no states.
 */
export function contextualForeground(
	slot: ForegroundSlot,
	state: InteractionState = 'rest',
): string {
	if (slot === 'primary')
		return fallbackVar(foregroundOverride.primary, vars.color.foreground.primary);
	if (slot === 'secondary') {
		return fallbackVar(foregroundOverride.secondary, vars.color.foreground.secondary);
	}
	return fallbackVar(foregroundOverride.tone, vars.color.foreground[slot][state]);
}

/**
 * The colour of disabled text that sits on whatever surface surrounds it, such as a field label.
 * On a standard surface or any subtle fill, the theme's disabled token. On a solid fill, which has
 * no disabled leaf, the fill's on-solid, so the text stays readable and the control's own
 * disabled treatment carries the state.
 */
export function contextualDisabledForeground(): string {
	return fallbackVar(foregroundOverride.secondary, vars.color.foreground.disabled);
}

/**
 * Pairs a recognised background with its foreground context and sets `color` to contextual
 * primary, so the painted element and everything that inherits from it read correctly. Spread it
 * into any style rule, condition, or state selector that changes the background. Never set the
 * background without it, except through `surfaceFillStyle()` where the context stays the same.
 */
export function surfaceStyle(background: SurfaceBackground): SurfaceStyle {
	const pairing = surfaceStyles.get(background);
	if (!pairing) throw new Error(`No foreground pairing for the ${background} background.`);
	return pairing;
}

/**
 * Changes only the fill of an element that already spreads `surfaceStyle()`. Use it in a state
 * selector whose background keeps the same foreground context: another state of the same role's
 * solid, or another standard surface.
 */
export function surfaceFillStyle(background: SurfaceBackground) {
	const { backgroundColor } = surfaceStyle(background);
	return { backgroundColor, vars: { [surfaceFill.rest]: backgroundColor } };
}

/**
 * The two foreground contexts a background can set, each with the values that differ between its
 * backgrounds. `Box` writes one rule per context, and passes the values through variables.
 */
export const surfaceContexts = {
	neutral: {
		style: ([fill = '']: ReadonlyArray<string>) => neutralContext(fill),
		valueCount: 1,
	},
	solid: {
		style: ([fill = '', hover = '', pressed = '', onSolid = '']: ReadonlyArray<string>) => {
			return solidContext({ fill, hover, onSolid, pressed });
		},
		valueCount: 4,
	},
} as const;

/** A resting background's context, and the values it passes to that context's `style`. */
export function surfaceContextValues(background: RestingSurfaceBackground): {
	context: keyof typeof surfaceContexts;
	values: Array<string>;
} {
	const role = SEMANTIC_ROLES.find((name) => background === `${name}.solid.rest`);
	if (role === undefined) {
		return { context: 'neutral', values: [surfaceStyle(background).backgroundColor] };
	}
	const { fill, hover, onSolid, pressed } = solidValues(role, 'rest');
	return { context: 'solid', values: [fill, hover, pressed, onSolid] };
}

/**
 * Undoes `surfaceStyle` on an element that stops painting a fill in some state, such as inline code
 * inside a code block. The element turns transparent and takes its parent's colour and foreground
 * context again.
 */
export function transparentSurfaceStyle(): SurfaceStyle {
	return {
		backgroundColor: 'transparent',
		color: 'inherit',
		vars: {
			[foregroundOverride.primary]: 'inherit',
			[foregroundOverride.secondary]: 'inherit',
			[foregroundOverride.tone]: 'inherit',
			[focusContext]: 'inherit',
		},
	};
}

function neutralContext(backgroundColor: string): SurfaceStyle {
	return {
		backgroundColor,
		color: vars.color.foreground.primary,
		vars: {
			...neutralForegroundContextVars(),
			[surfaceFinish.hover]: 'initial',
			[surfaceFinish.pressed]: 'initial',
			[surfaceShadow.pressed]: 'initial',
			[surfaceFill.rest]: backgroundColor,
			[surfaceFill.hover]: vars.interaction.tint.hover,
			[surfaceFill.pressed]: vars.interaction.tint.pressed,
		},
	};
}

/**
 * Resets solid foreground overrides so descendants read the neutral text and role tokens, and focus
 * rings inside read `color.focus`.
 */
function neutralForegroundContextVars() {
	return {
		[foregroundOverride.primary]: 'initial',
		[foregroundOverride.secondary]: 'initial',
		[foregroundOverride.tone]: 'initial',
		[focusContext]: 'initial',
	};
}

type SolidValues = Record<'fill' | 'hover' | 'onSolid' | 'pressed', string>;

function solidValues(role: SemanticRole, state: SolidInteractionState): SolidValues {
	const { solid } = vars.color.background[role];
	return {
		fill: solid[state],
		hover: solid.hover,
		onSolid: vars.color.foreground[role].onSolid,
		pressed: solid.pressed,
	};
}

function solidContext({ fill, hover, onSolid, pressed }: SolidValues): SurfaceStyle {
	return {
		backgroundColor: fill,
		color: onSolid,
		vars: {
			[surfaceFinish.hover]: vars.controlFinish.raised,
			[surfaceFinish.pressed]: `${vars.controlFinish.recessed}, ${vars.controlFinish.recessed}`,
			[surfaceShadow.pressed]: `${vars.shadow.inset}, ${vars.shadow.inset}, ${vars.shadow.inset}`,
			[surfaceFill.rest]: fill,
			[surfaceFill.hover]: hover,
			[surfaceFill.pressed]: pressed,
			[foregroundOverride.primary]: onSolid,
			[foregroundOverride.secondary]: onSolid,
			[foregroundOverride.tone]: onSolid,
			[focusContext]: onSolid,
		},
	};
}

const surfaceStyles = new Map<SurfaceBackground, SurfaceStyle>();
for (const [surface, backgroundColor] of typedEntries(vars.color.background.surface)) {
	surfaceStyles.set(`surface.${surface}`, neutralContext(backgroundColor));
}
for (const role of SEMANTIC_ROLES) {
	surfaceStyles.set(`${role}.subtle`, neutralContext(vars.color.background[role].subtle));
	for (const state of SOLID_STATES) {
		surfaceStyles.set(`${role}.solid.${state}`, solidContext(solidValues(role, state)));
	}
}
