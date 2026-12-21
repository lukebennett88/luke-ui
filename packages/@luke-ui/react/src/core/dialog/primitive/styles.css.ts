import { createVar } from '@vanilla-extract/css';
import { breakpoints } from '../../../theme/breakpoints.js';
import { vars } from '../../../theme/contract.css.js';
import { iconButtonSizes } from '../../icon-button/recipe.css.js';
import { style } from '../../styles/layered-style.css.js';
import { overlayMotion } from '../../styles/overlay-motion.js';
import { surfaceStyle } from '../../styles/surface.js';

// React Aria's `ModalOverlay` sets `--visual-viewport-height` from the visual viewport, which
// shrinks when a virtual keyboard opens. Sizing the overlay to it keeps the centred surface above
// the keyboard. `100dvh` covers the first render, before the property is set.
const visualViewportBlockSize = 'var(--visual-viewport-height, 100dvh)';

const edgeGap = vars.space['16'];

// Safe-area insets are physical. Take the larger side for both inline edges so the gap holds in
// either writing direction.
const inlineEdgeGap = `max(${edgeGap}, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))`;

export const dialogOverlay = style(
	overlayMotion({
		hidden: { opacity: 0 },
		properties: ['opacity'],
		rule: {
			alignItems: 'center',
			backgroundColor: vars.color.background.backdrop,
			blockSize: visualViewportBlockSize,
			boxSizing: 'border-box',
			display: 'flex',
			insetBlockStart: 0,
			insetInline: 0,
			justifyContent: 'center',
			paddingBlockEnd: `max(${edgeGap}, env(safe-area-inset-bottom, 0px))`,
			paddingBlockStart: `max(${edgeGap}, env(safe-area-inset-top, 0px))`,
			paddingInline: inlineEdgeGap,
			position: 'fixed',
			// A floor above application page content. The mobile tray uses the same value.
			zIndex: 100,
		},
	}),
);

const raisedSurface = surfaceStyle('surface.raised');

// The content padding, which widens with the root container. The dialog portals to `<body>`, so the
// unnamed query measures the root container.
const dialogPadding = createVar('dialog-padding');

export const dialogSurface = style(
	overlayMotion({
		hidden: { opacity: 0, translate: `0 ${vars.space['8']}` },
		properties: ['opacity', 'translate'],
		rule: {
			...raisedSurface,
			borderColor: vars.color.border.decorative,
			borderRadius: vars.radius.overlay,
			borderStyle: 'solid',
			borderWidth: vars.borderWidth.thin,
			boxShadow: vars.shadow.overlay,
			boxSizing: 'border-box',
			// A column, so `Dialog` can shrink its content to fit and scroll only the body. Content that
			// does not shrink keeps its height, and the surface scrolls it.
			display: 'flex',
			flexDirection: 'column',
			inlineSize: '28rem',
			maxBlockSize: '100%',
			maxInlineSize: '100%',
			outline: 'none',
			overflowY: 'auto',
			overscrollBehavior: 'contain',
			translate: 'none',
			// Merge, not replace: the surface pairing's variables give a low Button the surface's own
			// fill and reset the foreground context.
			vars: { ...raisedSurface.vars, [dialogPadding]: vars.space['24'] },
			'@container': {
				[`(inline-size >= ${breakpoints.bp640}px)`]: {
					vars: { [dialogPadding]: vars.space['32'] },
				},
			},
			'@media': {
				'(forced-colors: active)': {
					backgroundColor: 'Canvas',
					borderColor: 'CanvasText',
					boxShadow: 'none',
				},
			},
		},
	}),
);

export const dialogContent = style({
	outline: 'none',
	padding: dialogPadding,
});

// `Dialog` keeps its header and actions in view and scrolls only its body, in a `ScrollFade`
// between them. The content shrinks to the surface, and the body takes the space left.
const focusRingGutter = vars.space['4'];

export const dialogLayout = style({
	display: 'flex',
	flexDirection: 'column',
	minBlockSize: 0,
	paddingBlock: dialogPadding,
	paddingInline: 0,
});

export const dialogLayoutHeader = style({
	flexShrink: 0,
	paddingInline: dialogPadding,
});

// The scrollport clips what overflows it, so the body pads its content by the focus ring's width
// and pulls back by the same amount, keeping a focused control's ring in view without moving it.
// The gap below the header is smaller than Alert dialog's, because the edge fade adds to it while
// the body scrolls.
export const dialogLayoutBody = style({
	flexGrow: 1,
	flexShrink: 1,
	marginBlockEnd: `calc(${focusRingGutter} * -1)`,
	marginBlockStart: `calc(${vars.space['24']} - ${focusRingGutter})`,
	paddingBlock: focusRingGutter,
	paddingInline: dialogPadding,
});

export const dialogLayoutActions = style({
	flexShrink: 0,
	marginBlockStart: vars.space['24'],
	paddingInline: dialogPadding,
});

// The close button is taller than the title's cap height, so in the Lockup row it would push the
// title down and widen the gap below it. Negative block margins shrink the rail's margin box to
// `1cap`, so the title sits where it does without a close button and the button overhangs the
// padding. The same margin at the inline end puts the button the same distance from the top and
// end edges.
const closeButtonOverhang = `calc((1cap - ${iconButtonSizes.small}) / 2)`;

export const dialogCloseButtonRail = style({
	marginBlock: closeButtonOverhang,
	marginInlineEnd: closeButtonOverhang,
});

// Below `bp640`, the same root container query as `dialogSurface`, actions stack in source order
// and stretch to the full width. Keeping source order keeps the visual order and the focus order
// the same.
export const dialogActions = style({
	display: 'flex',
	flexDirection: 'column',
	gap: vars.space['8'],
	'@container': {
		[`(inline-size >= ${breakpoints.bp640}px)`]: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			justifyContent: 'flex-end',
		},
	},
});
