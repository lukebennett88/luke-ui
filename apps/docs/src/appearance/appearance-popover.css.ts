import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { overlayMotion } from '../lib/overlay-motion.js';
import { siteHeaderDesktopMinInlineSize } from '../navigation/docs-container-queries.js';

// The compact header shows the swatch alone. The desktop header adds the colour-mode glyph.
export const trigger = style({
	'@layer': {
		components: {
			columnGap: vars.space['8'],
			paddingInline: vars.space['12'],
		},
	},
});

// Painted with the active theme's tokens, so it reads as Tactile or Paper in either colour mode.
export const swatch = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.accent.solid.rest,
			backgroundImage: vars.controlFinish.resting,
			blockSize: '1rem',
			borderRadius: vars.radius.control,
			boxShadow: vars.shadow.resting,
			display: 'inline-block',
			flexShrink: 0,
			inlineSize: '1rem',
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
					inlineSize: '20rem',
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
