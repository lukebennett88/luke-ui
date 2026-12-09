import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';

export const root = style({
	'@layer': {
		components: {
			color: vars.color.foreground.primary,
			display: 'flex',
			flex: '1 1 auto',
			flexDirection: 'column',
			minBlockSize: '100dvh',
		},
	},
});

export const controls = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['16'],
		},
	},
});

// Side by side when there is room. Each choice keeps a width of its own, so a narrow screen stacks.
export const controlsInline = style({
	'@layer': {
		components: {
			flexDirection: 'row',
			flexWrap: 'wrap',
			gap: vars.space['16'],
		},
	},
});

globalStyle(`${controlsInline} > *`, { flex: '1 1 14rem' });
