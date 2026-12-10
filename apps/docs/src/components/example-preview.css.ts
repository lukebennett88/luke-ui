import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';
import { docsTabletMinWidthMedia } from '../navigation/docs-container-queries.js';
import { specimenStage } from './specimen-surface.js';

export const MIN_RESIZABLE_CARD_WIDTH = 640;
const OUTSIDE_STRIP_WIDTH = vars.space['12'];

const PREVIEW_CARD_CONTAINER = 'example-preview-card';
const previewCardResizable = `${PREVIEW_CARD_CONTAINER} (inline-size >= ${MIN_RESIZABLE_CARD_WIDTH}px)`;

/**
 * A `Box` around the stage paints the managed `surface.subdued` fill. The named container keeps
 * shell queries measuring the root.
 */
export const previewGroup = style({
	'@layer': {
		components: {
			...specimenStage,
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

export const previewCanvas = style({
	'@layer': {
		components: {
			containerType: 'inline-size',
		},
	},
});

/** Space beyond the previewed width. It paints nothing until dragged wider than its minimum. */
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

export const previewSeparator = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.border.decorative,
			cursor: 'col-resize',
			display: 'none',
			flexShrink: 0,
			inlineSize: '1px',
			position: 'relative',
			zIndex: 10,
			transitionDuration: vars.motion.feedback.duration,
			transitionProperty: 'background-color',
			transitionTimingFunction: vars.motion.feedback.easing,
			selectors: {
				'&[data-separator=hover]': {
					backgroundColor: vars.color.foreground.secondary,
				},
				'&[data-separator=active], &[data-separator=focus]': {
					backgroundColor: vars.color.foreground.primary,
				},
				// The grip draws the focus ring, so the one-pixel line draws none of its own.
				'&:focus-visible': {
					backgroundColor: vars.color.foreground.primary,
					outline: 'none',
				},
			},
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
				// Forced colours replace authored colours, so the line names a system colour.
				'(forced-colors: active)': {
					backgroundColor: 'ButtonBorder',
				},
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

/** The resting edge is `border.control.rest`, which the theme guarantees at 3:1 against surfaces. */
export const previewGripState = style({
	'@layer': {
		components: {
			borderColor: vars.color.border.control.rest,
			boxShadow: vars.shadow.resting,
			color: vars.color.foreground.secondary,
			pointerEvents: 'none',
			transform: 'translate(-50%, -50%)',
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
