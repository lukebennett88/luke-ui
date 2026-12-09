import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { docsTabletMinInlineSize } from '../navigation/docs-container-queries.js';

export const section = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['32'],
		},
	},
});

export const intro = style({
	'@layer': {
		components: {
			alignItems: 'end',
			display: 'grid',
			gap: vars.space['24'],
			gridTemplateColumns: 'minmax(0, 1fr)',
			'@container': {
				[docsTabletMinInlineSize]: {
					gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 28rem)',
				},
			},
		},
	},
});

export const introCopy = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['16'],
			maxInlineSize: '36rem',
		},
	},
});

export const controls = style({
	'@layer': {
		components: {
			inlineSize: '100%',
		},
	},
});

// One frame holds the whole sheet. Its two columns and its footer are divided by hairlines, so the
// sheet reads as a single screen, not a grid of cards.
export const sheet = style({
	'@layer': {
		components: {
			overflow: 'clip',
		},
	},
});

export const form = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
		},
	},
});

export const columns = style({
	'@layer': {
		components: {
			display: 'grid',
			gridTemplateColumns: 'minmax(0, 1fr)',
			'@container': {
				[docsTabletMinInlineSize]: {
					gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
				},
			},
		},
	},
});

export const column = style({
	'@layer': {
		components: {
			padding: vars.space['24'],
			selectors: {
				'& + &': {
					borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
				},
			},
			'@container': {
				[docsTabletMinInlineSize]: {
					padding: vars.space['32'],
					selectors: {
						'& + &': {
							borderBlockStart: 'none',
							borderInlineStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
						},
					},
				},
			},
		},
	},
});

export const footer = style({
	'@layer': {
		components: {
			alignItems: 'center',
			borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			display: 'flex',
			flexWrap: 'wrap',
			gap: vars.space['16'],
			justifyContent: 'space-between',
			padding: vars.space['16'],
			'@container': {
				[docsTabletMinInlineSize]: {
					paddingBlock: vars.space['16'],
					paddingInline: vars.space['32'],
				},
			},
		},
	},
});

export const footerActions = style({
	'@layer': {
		components: {
			alignItems: 'center',
			display: 'flex',
			flexWrap: 'wrap',
			gap: vars.space['8'],
		},
	},
});
