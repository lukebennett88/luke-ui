import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';
import { docsTabletMinInlineSize } from '../navigation/docs-container-queries.js';

export const section = style({
	'@layer': {
		components: {
			display: 'grid',
			gap: vars.space['32'],
			gridTemplateColumns: 'minmax(0, 1fr)',
			'@container': {
				[docsTabletMinInlineSize]: {
					gap: vars.space['48'],
					gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)',
				},
			},
		},
	},
});

export const intro = style({
	'@layer': {
		components: {
			alignSelf: 'start',
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['16'],
		},
	},
});

export const list = style({
	'@layer': {
		components: {
			borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			listStyle: 'none',
			margin: 0,
			padding: 0,
		},
	},
});

export const item = style({
	'@layer': {
		components: {
			borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
		},
	},
});

// The whole row is the link. Hover tints it, and the arrow moves a little, so the row reads as
// something to press without a box around it.
export const entry = style({
	'@layer': {
		components: {
			alignItems: 'center',
			color: vars.color.foreground.primary,
			columnGap: vars.space['16'],
			display: 'flex',
			justifyContent: 'space-between',
			paddingBlock: vars.space['16'],
			paddingInline: vars.space['8'],
			textDecoration: 'none',
			transition: `background-color ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
			selectors: {
				'&:hover': {
					backgroundColor: vars.color.background.neutral.subtle,
				},
				// Inset the global ring so the list's hairlines do not clip it.
				'&:focus-visible': {
					outlineOffset: '-2px',
				},
			},
			'@media': {
				'(prefers-reduced-motion: reduce)': { transition: 'none' },
			},
		},
	},
});

export const entryText = style({
	'@layer': {
		components: {
			display: 'flex',
			flexDirection: 'column',
			gap: vars.space['8'],
			minInlineSize: 0,
		},
	},
});

export const entryTitle = style({
	'@layer': {
		components: {
			fontSize: vars.font.heading4.fontSize,
			fontWeight: vars.font.weight.heading,
			lineHeight: vars.font.heading4.lineHeight,
		},
	},
});

export const entryDescription = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			fontSize: vars.font.body.fontSize,
			lineHeight: vars.font.body.lineHeight,
		},
	},
});

export const entryIcon = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			flexShrink: 0,
			transition: `translate ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
			selectors: {
				[`${entry}:hover &`]: {
					color: vars.color.foreground.primary,
					translate: '0.25rem 0',
				},
				[`${entry}:dir(rtl) &`]: { scale: '-1 1' },
			},
			'@media': {
				'(prefers-reduced-motion: reduce)': { transition: 'none' },
			},
		},
	},
});
