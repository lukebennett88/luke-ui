import { globalStyle as vanillaGlobalStyle, style as vanillaStyle } from '@vanilla-extract/css';
import type { GlobalStyleRule, StyleRule } from '@vanilla-extract/css';

// `app.css` sets the order of these layers. Import this module only from `.css.ts` files. It is a
// plain `.ts` file because Vanilla Extract cannot serialise functions that a `.css.ts` file exports.

type LayeredStyleRule = Omit<StyleRule, '@layer'>;
type LayeredGlobalStyleRule = Omit<GlobalStyleRule, '@layer'>;

/** A class in the `components` layer, above Luke UI. Use it for docs-owned UI. */
export function style(rule: LayeredStyleRule): string {
	return vanillaStyle({ '@layer': { components: rule } });
}

/** A class in the `base` layer, below Luke UI, for a default that any component style may override. */
export function baseStyle(rule: LayeredStyleRule): string {
	return vanillaStyle({ '@layer': { base: rule } });
}

/** A global selector in the `components` layer, such as a descendant of a docs-owned class. */
export function globalStyle(selector: string, rule: LayeredGlobalStyleRule): void {
	vanillaGlobalStyle(selector, { '@layer': { components: rule } });
}
