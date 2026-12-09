import { style } from '@vanilla-extract/css';

/**
 * How far the dialog specimens shrink. Every dialog card uses this one factor, so the three read as
 * the same size of dialog. At 0.5 the 22rem surface fills the narrowest stage (11rem) and the
 * body text still lands near 8px.
 */
export const DIALOG_SPECIMEN_SCALE = 0.6;

/**
 * Centres a scaled dialog in the stage without taking part in its layout, so the stage's flex
 * centring and its padding do not depend on the unscaled size. It is a container wider than the
 * dialog's own `bp640`, because the real dialog widens its padding and lays its actions in a row
 * from that container width. Measuring a card instead would change the dialog with the viewport.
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

/** The width of the dialog before it is scaled. */
export const dialogSpecimenSurface = style({
	'@layer': {
		components: {
			inlineSize: '18rem',
		},
	},
});
