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

// The content padding. The surface sets it so its radius can follow it. The dialog portals to
// `<body>`, so the unnamed query measures the root container.
const dialogPadding = createVar('dialog-padding');

// The surface radius is the control radius plus the padding and the border, so a control at the
// content's edge, such as a full-width action, has corners concentric with the surface's. The `min`
// keeps the surface square when controls are square: `0 * 999` wins over the sum.
const dialogRadius = `min(calc(${vars.radius.control} * 999), calc(${vars.radius.control} + ${dialogPadding} + ${vars.borderWidth.thin}))`;

export const dialogSurface = style(
	overlayMotion({
		hidden: { opacity: 0, translate: `0 ${vars.space['8']}` },
		properties: ['opacity', 'translate'],
		rule: {
			...raisedSurface,
			borderColor: vars.color.border.decorative,
			borderRadius: dialogRadius,
			borderStyle: 'solid',
			borderWidth: vars.borderWidth.thin,
			boxShadow: vars.shadow.overlay,
			boxSizing: 'border-box',
			inlineSize: '28rem',
			maxBlockSize: '100%',
			maxInlineSize: '100%',
			outline: 'none',
			overflowY: 'auto',
			overscrollBehavior: 'contain',
			translate: 'none',
			vars: { [dialogPadding]: vars.space['16'] },
			'@container': {
				[`(inline-size >= ${breakpoints.bp640}px)`]: {
					vars: { [dialogPadding]: vars.space['24'] },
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
