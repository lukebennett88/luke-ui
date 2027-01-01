import { vars } from '@luke-ui/react/theme';
import { style } from '../styles/layered-style.js';

export const root = style({
	color: vars.color.foreground.primary,
	display: 'flex',
	flex: '1 1 auto',
	flexDirection: 'column',
	minBlockSize: '100dvh',
});
