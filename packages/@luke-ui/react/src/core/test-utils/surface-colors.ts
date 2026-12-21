import { vars } from '@luke-ui/react/theme';
import { SEMANTIC_ROLES } from '../../theme/contrast-policy.js';
import { contextualForeground } from '../styles/surface.js';
import type { SurfaceBackground } from '../styles/surface.js';

type SemanticRole = (typeof SEMANTIC_ROLES)[number];

/** A Box background value, or any recognised fill with its interaction state. */
export type PairedBackground = SurfaceBackground | `${SemanticRole}.solid`;

/** Every contextual foreground slot, in a stable order. */
const FOREGROUND_SLOTS = ['primary', 'secondary', ...SEMANTIC_ROLES] as const;

export type ForegroundSlot = (typeof FOREGROUND_SLOTS)[number];

/** The computed colour `value` resolves to inside `parent`, for comparing with computed styles. */
export function resolvedColor(value: string, parent: Element): string {
	const probe = parent.appendChild(document.createElement('span'));
	probe.style.color = value;
	const color = getComputedStyle(probe).color;
	probe.remove();
	return color;
}

/** The fill, text colour, and contextual foreground slots `element` computes. */
export function surfaceColors(element: Element) {
	const computed = getComputedStyle(element);
	return {
		background: computed.backgroundColor,
		color: computed.color,
		foreground: Object.fromEntries(
			FOREGROUND_SLOTS.map((slot) => [slot, resolvedColor(contextualForeground(slot), element)]),
		),
	};
}

/** The theme token each foreground slot reads on `background`. */
function pairedTokens(background: PairedBackground): Record<ForegroundSlot, string> {
	const [group, level] = background.split('.') as [string, string];
	if (level === 'solid') {
		const { onSolid } = vars.color.foreground[group as SemanticRole];
		return {
			primary: onSolid,
			secondary: onSolid,
			...Object.fromEntries(SEMANTIC_ROLES.map((role) => [role, onSolid])),
		} as Record<ForegroundSlot, string>;
	}
	return {
		primary: vars.color.foreground.primary,
		secondary: vars.color.foreground.secondary,
		...Object.fromEntries(SEMANTIC_ROLES.map((role) => [role, vars.color.foreground[role].rest])),
	} as Record<ForegroundSlot, string>;
}

/** The colours `background` pairs with, resolved in `element`'s own colour mode. */
export function pairedColors(element: Element, background: PairedBackground) {
	const [group, level, state = 'rest'] = background.split('.') as [string, string, string?];
	let fill: string;
	if (group === 'surface') {
		fill = vars.color.background.surface[level as keyof typeof vars.color.background.surface];
	} else if (level === 'subtle') {
		fill = vars.color.background[group as SemanticRole].subtle;
	} else {
		fill =
			vars.color.background[group as SemanticRole].solid[state as 'rest' | 'hover' | 'pressed'];
	}
	const tokens = pairedTokens(background);

	return {
		background: resolvedColor(fill, element),
		color: resolvedColor(tokens.primary, element),
		foreground: Object.fromEntries(
			FOREGROUND_SLOTS.map((slot) => [slot, resolvedColor(tokens[slot], element)]),
		),
	};
}

/**
 * The colours a field control's well pairs with: the subdued pairing, with a fill half a step from
 * the base surface toward the subdued one.
 */
export function pairedWellColors(element: Element) {
	const { surface } = vars.color.background;
	return {
		...pairedColors(element, 'surface.subdued'),
		background: resolvedColor(
			`color-mix(in oklab, ${surface.subdued} 50%, ${surface.base})`,
			element,
		),
	};
}

/**
 * `surfaceColors` once running colour transitions finish. Controls transition their fill and text
 * colour, so a state change reads the end value rather than an interpolated one.
 */
export function settledSurfaceColors(element: Element) {
	// `getAnimations()` flushes style first, so it includes any transition the last change started.
	for (const animation of document.getAnimations()) {
		if (animation instanceof CSSTransition) animation.finish();
	}
	return surfaceColors(element);
}

/**
 * Sets the state attributes React Aria puts on a pressable element. Toggling them directly isolates
 * the styling contract each state selects from React Aria's pointer handling, which it owns.
 */
export function setInteractionState(element: Element, state: 'rest' | 'hover' | 'pressed'): void {
	if (state === 'rest') element.removeAttribute('data-hovered');
	else element.setAttribute('data-hovered', 'true');
	if (state === 'pressed') element.setAttribute('data-pressed', 'true');
	else element.removeAttribute('data-pressed');
}
