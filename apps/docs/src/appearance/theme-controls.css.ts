import { vars } from '@luke-ui/react/theme';
import { globalStyle as unlayeredGlobalStyle } from '@vanilla-extract/css';
import { style } from '../styles/layered-style.js';

export const root = style({
	color: vars.color.foreground.primary,
	display: 'flex',
	flex: '1 1 auto',
	flexDirection: 'column',
	minBlockSize: '100dvh',
});

export const controls = style({
	display: 'flex',
	flexDirection: 'column',
	gap: vars.space['16'],
});

// Side by side when there is room. Each choice has a 14rem basis, so a narrow screen wraps them.
export const controlsInline = style({
	flexDirection: 'row',
	flexWrap: 'wrap',
	gap: vars.space['16'],
});

unlayeredGlobalStyle(`${controlsInline} > *`, { flex: '1 1 14rem' });
