import { vars } from '@luke-ui/react/theme';

/*
 * The token contract as a grammar: which names exist and how their segments combine. The token
 * reference page renders these sections instead of one flat list. Names come from the public `vars`
 * object so an invalid or missing segment fails TypeScript. Building the sections still throws when
 * a token is unclassified or classified twice.
 *
 * Client-safe: no Node built-ins.
 */

/** A top-level branch of the public theme contract, for example `color` or `motion`. */
export type ThemeTokenFamily = keyof typeof vars;

/** One public token: the `vars` path and the `--luke-*` custom property it resolves to. */
export interface ThemeToken {
	family: ThemeTokenFamily;
	path: string;
	variable: string;
}

/** Every leaf of `vars`, in contract order. */
const themeTokens: ReadonlyArray<ThemeToken> = (
	Object.keys(vars) as Array<ThemeTokenFamily>
).flatMap((family) => tokensUnder(family, family, vars[family]));

/** Lists the leaves at and below `node`. A leaf is the `var(--luke-*)` reference for its path. */
function tokensUnder(
	family: ThemeTokenFamily,
	path: string,
	node: object | string,
): Array<ThemeToken> {
	if (typeof node === 'string') {
		return [{ family, path, variable: node.slice('var('.length, -')'.length) }];
	}
	return Object.entries(node).flatMap(([key, child]) =>
		tokensUnder(family, `${path}.${key}`, child),
	);
}

/** Fails compilation when `List` omits any `Key`. Invalid extras are rejected by `satisfies`. */
type AssertExhaustive<Key extends string, List extends ReadonlyArray<Key>> =
	Exclude<Key, List[number]> extends never ? true : Exclude<Key, List[number]>;

export type Role = Exclude<keyof typeof vars.color.background, 'surface' | 'backdrop' | 'skeleton'>;

/** Semantic roles under `vars.color.background` / `foreground`, in contract order. */
const ROLES = [
	'neutral',
	'accent',
	'info',
	'success',
	'warning',
	'danger',
] as const satisfies ReadonlyArray<Role>;
true satisfies AssertExhaustive<Role, typeof ROLES>;

export type ColorFamilyId = keyof typeof vars.color;

/**
 * Top-level branches under `vars.color`, in the order the reference page lists them. Not the
 * declaration order of `themeContractTree.color`.
 */
const COLOR_FAMILIES = [
	'background',
	'foreground',
	'border',
	'focus',
] as const satisfies ReadonlyArray<ColorFamilyId>;
true satisfies AssertExhaustive<ColorFamilyId, typeof COLOR_FAMILIES>;

interface ColorRoleGroup {
	role: Role;
	tokens: ReadonlyArray<ThemeToken>;
}

interface ColorFamilySection {
	id: ColorFamilyId;
	/**
	 * Role subgroups for `background` and `foreground`. Other families stay a single list in
	 * contract order.
	 */
	roles: ReadonlyArray<ColorRoleGroup> | null;
	/** Flat token list when `roles` is null. Empty when tokens live under `roles`. */
	tokens: ReadonlyArray<ThemeToken>;
}

type TypeStyleName = Exclude<keyof typeof vars.font, 'family' | 'weight'>;

/** Public type styles, smallest first, matching `vars.font` style keys. */
const TYPE_STYLES = [
	'caption',
	'label',
	'body',
	'lead',
	'heading4',
	'heading3',
	'heading2',
	'heading1',
	'display',
] as const satisfies ReadonlyArray<TypeStyleName>;
true satisfies AssertExhaustive<TypeStyleName, typeof TYPE_STYLES>;

type TypeProperty = keyof typeof vars.font.body;

/** Leaves shared by every public type style on `vars.font.<style>`. */
const TYPE_PROPERTIES = [
	'fontFamily',
	'fontSize',
	'fontWeight',
	'letterSpacing',
	'lineHeight',
] as const satisfies ReadonlyArray<TypeProperty>;
true satisfies AssertExhaustive<TypeProperty, typeof TYPE_PROPERTIES>;

interface TypeStyleRow {
	style: TypeStyleName;
	tokens: Readonly<Record<TypeProperty, ThemeToken>>;
}

interface TypographySection {
	/** `font.family.*`. */
	families: ReadonlyArray<ThemeToken>;
	/** One row per type style, smallest first, with a token per property. */
	styles: ReadonlyArray<TypeStyleRow>;
	/** `font.weight.*`. */
	weights: ReadonlyArray<ThemeToken>;
}

/** Top-level `vars` branches that are one flat catalogue scale each. */
type ScaleRoot = Exclude<keyof typeof vars, 'color' | 'font' | 'motion'>;

/** Treatments under `vars.motion`. */
type MotionBranch = Extract<keyof typeof vars.motion, string>;

/** `vars.motion` splits into one scale per treatment (`feedback` → `motionFeedback`, …). */
type MotionScaleId = {
	[K in MotionBranch]: `motion${Capitalize<K>}`;
}[MotionBranch];

type ScaleId = ScaleRoot | MotionScaleId;

/** Valid `[path prefix, scale id]` pairs derived from `vars`. Wrong pairings fail `satisfies`. */
type ScalePrefixEntry =
	| {
			[K in ScaleRoot]: readonly [`${K}.`, K];
	  }[ScaleRoot]
	| {
			[K in MotionBranch]: readonly [`motion.${K}.`, `motion${Capitalize<K>}`];
	  }[MotionBranch];

interface TokenScale {
	id: ScaleId;
	tokens: ReadonlyArray<ThemeToken>;
}

/**
 * Path prefix → scale id. Longest / most specific prefixes first. Each `ScaleId` appears once so a
 * new `vars` root cannot land without a catalogue home.
 */
const SCALE_PREFIXES = [
	['motion.enter.', 'motionEnter'],
	['motion.exit.', 'motionExit'],
	['motion.feedback.', 'motionFeedback'],
	['borderWidth.', 'borderWidth'],
	['controlFinish.', 'controlFinish'],
	['controlSize.', 'controlSize'],
	['interaction.', 'interaction'],
	['shadow.', 'shadow'],
	['radius.', 'radius'],
	['space.', 'space'],
] as const satisfies ReadonlyArray<ScalePrefixEntry>;

type ScaleIdFromPrefixes = (typeof SCALE_PREFIXES)[number][1];
true satisfies AssertExhaustive<ScaleId, ReadonlyArray<ScaleIdFromPrefixes>>;

const SCALE_IDS = SCALE_PREFIXES.map(([, scale]) => scale);

export interface TokenSections {
	colors: ReadonlyArray<ColorFamilySection>;
	scales: Readonly<Record<ScaleId, TokenScale>>;
	typography: TypographySection;
}

/**
 * Sorts every token into exactly one section. Throws when a token matches no section or more than
 * one, or when a grammar cell has no token, because a reference that quietly omits or duplicates
 * part of the contract is worse than one that fails to build.
 */
function buildTokenSections(tokens: ReadonlyArray<ThemeToken> = themeTokens): TokenSections {
	const unclassified: Array<string> = [];
	const duplicated: Array<string> = [];

	for (const token of tokens) {
		const matchCount = SECTION_MATCHERS.filter((matches) => matches(token.path)).length;
		if (matchCount === 0) unclassified.push(token.path);
		else if (matchCount > 1) duplicated.push(token.path);
	}

	if (unclassified.length > 0) {
		throw new Error(`No token section covers: ${unclassified.join(', ')}`);
	}
	if (duplicated.length > 0) {
		throw new Error(`More than one token section covers: ${duplicated.join(', ')}`);
	}

	const byPath = new Map(tokens.map((token) => [token.path, token]));

	return {
		colors: buildColorFamilies(tokens),
		scales: buildScales(tokens),
		typography: buildTypography(tokens, byPath),
	};
}

/** The `vars.color.<family>` branch a colour path belongs to. */
function colorFamilyOf(path: string): ColorFamilyId | undefined {
	const [root, family] = path.split('.');
	if (root !== 'color' || family === undefined || !(family in vars.color)) return;
	return family as ColorFamilyId;
}

const TYPE_STYLE_SET: ReadonlySet<string> = new Set(TYPE_STYLES);
const TYPE_PROPERTY_SET: ReadonlySet<string> = new Set(TYPE_PROPERTIES);

type TypographyPart = 'family' | 'style' | 'weight';

function typographyPartOf(path: string): TypographyPart | undefined {
	const [family, section, leaf, ...rest] = path.split('.');
	if (family !== 'font' || section === undefined || leaf === undefined || rest.length > 0) return;
	if (section === 'family') return 'family';
	if (section === 'weight') return 'weight';
	if (TYPE_STYLE_SET.has(section) && TYPE_PROPERTY_SET.has(leaf)) return 'style';
	return;
}

function scaleOf(path: string): ScaleId | undefined {
	for (const [prefix, scale] of SCALE_PREFIXES) {
		if (
			path.startsWith(prefix) &&
			(!path.slice(prefix.length).includes('.') || prefix === 'interaction.')
		)
			return scale;
	}
	return;
}

/** One per section: colours, typography, and scales. */
const SECTION_MATCHERS: ReadonlyArray<(path: string) => boolean> = [
	(path) => colorFamilyOf(path) !== undefined,
	(path) => typographyPartOf(path) !== undefined,
	(path) => scaleOf(path) !== undefined,
];

function buildColorFamilies(tokens: ReadonlyArray<ThemeToken>): ReadonlyArray<ColorFamilySection> {
	const byFamily = new Map<ColorFamilyId, Array<ThemeToken>>(COLOR_FAMILIES.map((id) => [id, []]));
	for (const token of tokens) {
		const family = colorFamilyOf(token.path);
		if (family !== undefined) byFamily.get(family)?.push(token);
	}

	return COLOR_FAMILIES.map((id) => {
		const familyTokens = byFamily.get(id) ?? [];
		if (id === 'background' || id === 'foreground') {
			return {
				id,
				roles: ROLES.map((role) => ({
					role,
					tokens: familyTokens.filter((token) => token.path.split('.')[2] === role),
				})),
				tokens: familyTokens.filter(
					(token) => !ROLES.some((role) => token.path.split('.')[2] === role),
				),
			};
		}
		return { id, roles: null, tokens: familyTokens };
	});
}

function buildTypography(
	tokens: ReadonlyArray<ThemeToken>,
	byPath: ReadonlyMap<string, ThemeToken>,
): TypographySection {
	const missing: Array<string> = [];
	const styles = TYPE_STYLES.map((style): TypeStyleRow => {
		const entries = TYPE_PROPERTIES.flatMap((property) => {
			const path = `font.${style}.${property}`;
			const token = byPath.get(path);
			if (token === undefined) {
				missing.push(path);
				return [];
			}
			return [[property, token] as const];
		});
		return { style, tokens: Object.fromEntries(entries) as Record<TypeProperty, ThemeToken> };
	});

	if (missing.length > 0)
		throw new Error(`Type style grid has no token for: ${missing.join(', ')}`);

	return {
		families: tokens.filter((token) => typographyPartOf(token.path) === 'family'),
		styles,
		weights: tokens.filter((token) => typographyPartOf(token.path) === 'weight'),
	};
}

function buildScales(tokens: ReadonlyArray<ThemeToken>): Readonly<Record<ScaleId, TokenScale>> {
	const byScale = new Map<ScaleId, Array<ThemeToken>>(SCALE_IDS.map((id) => [id, []]));
	for (const token of tokens) {
		const scale = scaleOf(token.path);
		if (scale !== undefined) byScale.get(scale)?.push(token);
	}
	function scaleFor(id: ScaleId): TokenScale {
		return { id, tokens: byScale.get(id) ?? [] };
	}

	return {
		borderWidth: scaleFor('borderWidth'),
		controlFinish: scaleFor('controlFinish'),
		controlSize: scaleFor('controlSize'),
		shadow: scaleFor('shadow'),
		interaction: scaleFor('interaction'),
		motionEnter: scaleFor('motionEnter'),
		motionExit: scaleFor('motionExit'),
		motionFeedback: scaleFor('motionFeedback'),
		radius: scaleFor('radius'),
		space: scaleFor('space'),
	};
}

export const tokenSections: TokenSections = buildTokenSections();

/** Capitalises a role id for a group label. */
export function roleLabel(role: Role): string {
	return `${role[0]?.toUpperCase() ?? ''}${role.slice(1)}`;
}
