import { style } from '@vanilla-extract/css';
import { appVars } from './styles/app-tokens.css.js';
import { PHONE } from './styles/style-rules.js';

/** The sticky chrome above the inset page surface. */
export const header = style({
	blockSize: appVars.topBarHeight,
	zIndex: 30,
});

export const reportTitle = style({
	'@container': { [PHONE]: { display: 'none' } },
});

export const logo = style({
	blockSize: '28px',
	display: 'block',
	flexShrink: 0,
	inlineSize: '28px',
});
