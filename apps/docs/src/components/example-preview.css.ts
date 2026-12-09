import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import { docsTabletMinWidthMedia } from '../navigation/docs-container-queries.js';
import { specimenSurface } from './specimen-surface.js';

export const MIN_RESIZABLE_CARD_WIDTH = 640;
const OUTSIDE_STRIP_WIDTH = vars.space['12'];

const PREVIEW_CARD_CONTAINER = 'example-preview-card';
const previewCardResizable = `${PREVIEW_CARD_CONTAINER} (inline-size >= ${MIN_RESIZABLE_CARD_WIDTH}px)`;

/**
 * The specimen stage: a quiet tint with the theme's own recess (see `specimenSurface`). Name the
 * card container so shell queries keep measuring the root.
 */
export const previewGroup = style({
	'@layer': {
		components: {
			...specimenSurface,
			containerName: PREVIEW_CARD_CONTAINER,
			containerType: 'inline-size',
			display: 'flex',
			isolation: 'isolate',
			overflow: 'hidden',
			position: 'relative',
		},
	},
});

// Inline panel styles set `min-width: 0`. Keep the outside strip open.
globalStyle(`${previewGroup} > [data-panel]:last-child`, {
	'@layer': {
		components: {
			'@media': {
				[docsTabletMinWidthMedia]: {
					'@container': {
						[previewCardResizable]: {
							minInlineSize: `${OUTSIDE_STRIP_WIDTH} !important`,
						},
					},
				},
			},
		},
	},
});

// The canvas is a container, so examples can query the width the stage gives them.
export const previewCanvas = style({
	'@layer': {
		components: {
			containerType: 'inline-size',
		},
	},
});

/**
 * Space beyond the previewed width. It paints nothing until the strip is dragged open wider than
 * its reserved minimum, so a stage at rest has no rail.
 */
export const previewOutside = style({
	'@layer': {
		components: {
			containerType: 'inline-size',
			position: 'relative',
		},
	},
});

export const previewOutsideFill = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.base,
			borderInlineStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			display: 'none',
			insetBlock: 0,
			insetInline: 0,
			position: 'absolute',
			'@container': {
				'(inline-size > 13px)': {
					display: 'block',
				},
			},
		},
	},
});

/**
 * A hit area with no visible rail. The grip is the only mark: it shows at rest, and sharpens when
 * the handle is hovered, pressed, or focused.
 */
export const previewSeparator = style({
	'@layer': {
		components: {
			backgroundColor: 'transparent',
			cursor: 'col-resize',
			display: 'none',
			flexShrink: 0,
			inlineSize: '1px',
			position: 'relative',
			zIndex: 10,
			// The grip draws the focus ring, so the one-pixel handle draws none of its own.
			selectors: {
				'&:focus-visible': {
					outline: 'none',
				},
			},
			'@media': {
				[docsTabletMinWidthMedia]: {
					'@container': {
						[previewCardResizable]: {
							display: 'block',
						},
					},
				},
			},
		},
	},
});

export const previewGripState = style({
	'@layer': {
		components: {
			borderColor: vars.color.border.decorative,
			boxShadow: vars.shadow.resting,
			color: vars.color.foreground.secondary,
			pointerEvents: 'none',
			// Inside the canvas edge, so the grip never needs a gutter of its own.
			transform: 'translate(calc(-100% - 4px), -50%)',
			transitionDuration: vars.motion.feedback.duration,
			transitionProperty: 'box-shadow, border-color, color',
			transitionTimingFunction: vars.motion.feedback.easing,
			selectors: {
				[`${previewSeparator}[data-separator=hover] &`]: {
					borderColor: vars.color.foreground.secondary,
					color: vars.color.foreground.primary,
				},
				[`${previewSeparator}[data-separator=active] &`]: {
					borderColor: vars.color.foreground.primary,
					color: vars.color.foreground.primary,
				},
				// An outline, not a shadow: it follows the grip's radius and survives forced colours.
				[`${previewSeparator}:focus-visible &, ${previewSeparator}[data-separator=focus] &`]: {
					borderColor: vars.color.foreground.primary,
					color: vars.color.foreground.primary,
					outline: `2px solid ${vars.color.focus}`,
					outlineOffset: '1px',
				},
			},
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
				// Forced colours drop shadows and backgrounds, so the border carries the grip.
				'(forced-colors: active)': {
					borderColor: 'ButtonBorder',
					color: 'ButtonText',
				},
			},
		},
	},
});
