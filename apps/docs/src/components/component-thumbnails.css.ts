import { globalStyle, style } from '../styles/layered-style.js';

const DIALOG_SPECIMEN_SCALE = 0.6;

/**
 * Centres the scaled dialog outside the stage's layout. Its container is wider than `bp640`, where
 * the real actions lay out in a row.
 */
export const dialogSpecimen = style({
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
});

export const dialogSpecimenSurface = style({
	inlineSize: '18rem',
});

/**
 * Draws a loading specimen still, as under `prefers-reduced-motion`, so a decorative thumbnail
 * never loops. The spinner keeps a visible arc.
 */
export const staticLoading = style({
	display: 'flex',
});

globalStyle(`${staticLoading} *`, {
	animationName: 'none',
});

globalStyle(`${staticLoading} circle`, {
	strokeDasharray: '25 100',
	strokeDashoffset: 0,
});
