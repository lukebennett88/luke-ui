import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { appVars } from '../styles/app-tokens.css.js';
import { focusRing, PHONE } from '../styles/style-rules.js';

const rule = `${vars.borderWidth.thin} solid color-mix(in oklab, ${vars.color.border.decorative} 55%, ${vars.color.background.surface.raised})`;

export const panels = style({
	display: 'grid',
	gridTemplateColumns: 'minmax(0, 1fr)',
});

export const paired = style({
	gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
});

export const panel = style({
	minInlineSize: 0,
	selectors: { '& + &': { borderInlineStart: rule } },
});

export const panelLabel = style({
	background: vars.color.background.surface.raised,
	borderBlock: rule,
	color: vars.color.foreground.secondary,
	fontSize: vars.font.caption.fontSize,
	fontWeight: vars.font.weight.heading,
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['12'],
});

export const afterLabel = style({ color: vars.color.foreground.accent.rest });

export const cameraShell = style({
	background: appVars.stage,
	position: 'relative',
});

export const camera = style({
	blockSize: 'clamp(18.75rem, 50dvh, 35rem)',
	overflow: 'auto',
	scrollbarGutter: 'stable',
	scrollbarWidth: 'thin',
	touchAction: 'pan-x pan-y pinch-zoom',
	selectors: { '&:focus-visible': focusRing('-2px') },
	'@container': {
		[PHONE]: { blockSize: 'clamp(12rem, 39dvh, 24rem)' },
	},
});

export const pannable = style({ cursor: 'grab' });
export const panning = style({ cursor: 'grabbing', userSelect: 'none' });

export const cameraContent = style({
	boxSizing: 'border-box',
	display: 'grid',
	inlineSize: 'max-content',
	minBlockSize: '100%',
	minInlineSize: '100%',
	padding: vars.space['12'],
	placeItems: 'safe center',
	'@container': { [PHONE]: { padding: vars.space['8'] } },
});

export const window = style({
	overflow: 'hidden',
	position: 'relative',
});

export const imageLayer = style({ inset: 0, position: 'absolute' });

/** Unfilled pixels on the After side of the divider use the stage's background. */
export const wipeLayer = style({ background: appVars.stage });

export const image = style({
	display: 'block',
	maxInlineSize: 'none',
	position: 'absolute',
});

export const pixelated = style({ imageRendering: 'pixelated' });

export const imageStatus = style({
	alignContent: 'center',
	color: vars.color.foreground.primary,
	display: 'grid',
	fontSize: vars.font.caption.fontSize,
	gap: vars.space['8'],
	inset: 0,
	justifyItems: 'center',
	paddingInline: vars.space['8'],
	pointerEvents: 'none',
	position: 'absolute',
	textAlign: 'center',
});

export const retry = style({ pointerEvents: 'auto' });

/** White and dark edges keep the magenta outline visible against either kind of screenshot. */
export const outline = style({
	borderRadius: '2px',
	boxShadow: `inset 0 0 0 1px oklch(1 0 0 / 0.85), 0 0 0 1px ${appVars.difference}, 0 0 0 2px oklch(0.15 0 0 / 0.55)`,
	pointerEvents: 'none',
	position: 'absolute',
	'@media': {
		'(forced-colors: active)': { outline: '1px solid Highlight' },
	},
});

export const outlineActive = style({
	boxShadow: `inset 0 0 0 1px oklch(1 0 0 / 0.85), 0 0 0 2px ${appVars.difference}, 0 0 0 3px oklch(0.15 0 0 / 0.55)`,
});

export const divider = style({
	blockSize: '100%',
	insetBlockStart: 0,
	insetInlineStart: '50%',
	pointerEvents: 'none',
	position: 'absolute',
	translate: '-50% 0',
});

export const dividerTrack = style({
	blockSize: '100%',
	inlineSize: '100%',
	position: 'relative',
});

export const dividerThumb = style({
	background: vars.color.border.decorative,
	blockSize: '100%',
	inlineSize: '1px',
	insetBlockStart: '50%',
	outline: 'none',
});

export const dividerHandle = style({
	alignItems: 'center',
	background: vars.color.background.surface.raised,
	border: rule,
	borderRadius: vars.radius.full,
	color: vars.color.foreground.secondary,
	cursor: 'ew-resize',
	display: 'grid',
	inlineSize: '20px',
	insetBlockStart: '50%',
	justifyItems: 'center',
	blockSize: '20px',
	pointerEvents: 'auto',
	position: 'absolute',
	touchAction: 'none',
	translate: '-50% -50%',
	selectors: {
		'&::before': { content: '""', inset: '-12px', position: 'absolute' },
		[`${dividerThumb}[data-focus-visible] &`]: focusRing('2px'),
	},
});
