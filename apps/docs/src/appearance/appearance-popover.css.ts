import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { overlayMotion } from '../lib/overlay-motion.js';
import { siteHeaderDesktopMinInlineSize } from '../navigation/docs-container-queries.js';

// The compact header shows the swatch alone, in a square button. The desktop header adds the
// colour-mode glyph, and the button grows to fit the pair. The glyph's drawing sits inside its cell,
// so its ink stops short of the edge, by 1.5px to 2px (about 13px of ink in a 16px cell). The end
// padding takes back 2px of that and keeps the button a whole number of pixels wide.
const GLYPH_INSET = '0.125rem';

export const trigger = style({
	'@layer': {
		components: {
			'@container': {
				[siteHeaderDesktopMinInlineSize]: {
					inlineSize: 'auto',
					minInlineSize: vars.controlSize['40'],
					paddingInlineEnd: `calc(${vars.space['12']} - ${GLYPH_INSET})`,
					paddingInlineStart: vars.space['12'],
				},
			},
		},
	},
});

// A filled shape reads larger than a 1.5 stroke of the same extent. The sun's ink is 12px across, so
// the swatch sits just above that, not at the glyph's 16px cell.
const SWATCH_SIZE = '0.875rem';

// Painted with the active theme's tokens, so it reads as Tactile or Paper in either colour mode.
export const swatch = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.accent.solid.rest,
			backgroundImage: vars.controlFinish.resting,
			blockSize: SWATCH_SIZE,
			borderRadius: vars.radius.control,
			boxShadow: vars.shadow.resting,
			display: 'block',
			flexShrink: 0,
			inlineSize: SWATCH_SIZE,
			'@media': {
				// Forced colours replace the theme's fill, so the swatch takes a system colour.
				'(forced-colors: active)': { backgroundColor: 'Highlight', forcedColorAdjust: 'none' },
			},
		},
	},
});

export const modeIcons = style({
	'@layer': {
		components: {
			display: 'none',
			'@container': {
				[siteHeaderDesktopMinInlineSize]: {
					display: 'inline-grid',
				},
			},
		},
	},
});

// Both glyphs share one cell and CSS picks one by colour mode, so the static render is right before
// the stored prefs are read.
const MODE_ICON_CELL = { gridArea: '1 / 1' } as const;
const DARK_ROOT = ':root[data-color-mode="dark"] &';
const SYSTEM_DARK_ROOT = ':root:not([data-color-mode]) &';

export const sunIcon = style({
	'@layer': {
		components: {
			...MODE_ICON_CELL,
			selectors: {
				[DARK_ROOT]: { visibility: 'hidden' },
			},
			'@media': {
				'(prefers-color-scheme: dark)': {
					selectors: {
						[SYSTEM_DARK_ROOT]: { visibility: 'hidden' },
					},
				},
			},
		},
	},
});

export const moonIcon = style({
	'@layer': {
		components: {
			...MODE_ICON_CELL,
			visibility: 'hidden',
			selectors: {
				[DARK_ROOT]: { visibility: 'visible' },
			},
			'@media': {
				'(prefers-color-scheme: dark)': {
					selectors: {
						[SYSTEM_DARK_ROOT]: { visibility: 'visible' },
					},
				},
			},
		},
	},
});

export const popover = style({
	'@layer': {
		components: {
			...overlayMotion({
				hidden: { opacity: 0, translate: '0 -4px' },
				properties: ['opacity', 'translate'],
				rule: {
					backgroundColor: vars.color.background.surface.raised,
					border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
					borderRadius: vars.radius.surface,
					boxShadow: vars.shadow.floating,
					inlineSize: '21rem',
					maxInlineSize: 'calc(100vw - 2rem)',
					translate: 'none',
					zIndex: 50,
				},
			}),
		},
	},
});

export const dialog = style({
	'@layer': {
		components: {
			outline: 'none',
		},
	},
});
