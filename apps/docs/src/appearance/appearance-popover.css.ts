import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { overlayMotion } from '../lib/overlay-motion.js';

export const modeIcons = style({
	'@layer': {
		components: {
			display: 'inline-grid',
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
