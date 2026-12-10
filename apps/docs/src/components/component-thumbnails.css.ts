import { globalStyle, style } from '@vanilla-extract/css';

/** How far the dialog specimens shrink. Every dialog card uses it, so the three read as one size. */
const DIALOG_SPECIMEN_SCALE = 0.6;

/**
 * Centres the scaled dialog without it taking part in the stage's layout. It is a container wider
 * than `bp640`, which is the width the real actions lay out in a row from.
 */
export const dialogSpecimen = style({
	'@layer': {
		components: {
			containerType: 'inline-size',
			display: 'flex',
			insetBlockStart: '50%',
			insetInlineStart: '50%',
			inlineSize: '40rem',
			justifyContent: 'center',
			pointerEvents: 'none',
			position: 'absolute',
			scale: String(DIALOG_SPECIMEN_SCALE),
			translate: '-50% -50%',
		},
	},
});

/** The dialog's width before scaling. */
export const dialogSpecimenSurface = style({
	'@layer': {
		components: {
			inlineSize: '18rem',
		},
	},
});

/**
 * A loading specimen drawn still, as under `prefers-reduced-motion`, so a decorative thumbnail
 * never runs an endless animation. The spinner keeps a visible arc and the skeleton its plain fill.
 */
export const staticLoading = style({
	'@layer': {
		components: {
			display: 'flex',
		},
	},
});

globalStyle(`${staticLoading} *`, {
	'@layer': {
		components: {
			animationName: 'none',
		},
	},
});

globalStyle(`${staticLoading} circle`, {
	'@layer': {
		components: {
			strokeDasharray: '25 100',
			strokeDashoffset: 0,
		},
	},
});
