import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { globalStyle, style } from '@vanilla-extract/css';
import {
	interactionStateBackgroundImage,
	interactionStateTransitionProperty,
} from './interaction-state';

export const collapsedLineCount = 6;

/** Set inline: how many lines the collapsed view shows. A short body shows all of itself. */
export const collapsedLinesVar = '--example-collapsed-lines';

export const root = style({
	'@layer': {
		components: {
			backgroundColor: vars.color.background.surface.base,
		},
	},
});

export const expanded = style({});

export const collapsible = style({
	'@layer': {
		components: {
			// Collapsing clips lines the browser could otherwise anchor scrolling to. Opting the block
			// out makes the toggle below it the anchor, so the toggle stays put.
			overflowAnchor: 'none',
		},
	},
});

export const fadesAtEnd = style({});

export const dedented = style({});

// The hidden `export default` wrapper indents the body one level, which is two columns wide.
// Pull the visible lines back to the viewport's edge.
globalStyle(`${dedented}:not(${expanded}) pre > code`, {
	'@layer': {
		components: {
			marginInlineStart: '-2ch',
		},
	},
});

// Scaffolding the collapsed view leaves out. Expanding shows the whole source, imports included.
globalStyle(`${collapsible}:not(${expanded}) [data-preamble]`, {
	'@layer': {
		components: {
			display: 'none',
		},
	},
});

// Animating rows between `0fr` and `1fr` reaches the content height without measuring it. The
// `pre` is the grid so its clip edge moves with the animated height. `clip`, unlike `hidden`, is
// not a scroll container, so keyboard scrolling and find-in-page cannot reveal clipped lines.
globalStyle(`${collapsible} pre`, {
	'@layer': {
		components: {
			display: 'grid',
			gridTemplateRows: '0fr',
			minBlockSize: `calc(${vars.font.label.lineHeight} * var(${collapsedLinesVar}, ${collapsedLineCount}))`,
			overflowY: 'clip',
			transition: `grid-template-rows ${vars.motion.enter.duration} ${vars.motion.enter.easing}`,
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
			},
		},
	},
});

globalStyle(`${collapsible}${expanded} pre`, {
	'@layer': {
		components: {
			gridTemplateRows: '1fr',
		},
	},
});

globalStyle(`${collapsible} pre > code`, {
	'@layer': {
		components: {
			minBlockSize: 0,
		},
	},
});

// Fade only when lines below are clipped. The mask leaves the scroll region's focus ring outside
// the text fade.
globalStyle(`${fadesAtEnd}:not(${expanded}) pre`, {
	'@layer': {
		components: {
			maskImage: 'linear-gradient(to bottom, #000 0%, #000 60%, transparent 100%)',
		},
	},
});

/** A full-width row under the code, in the page's quiet text colour. */
export const toggle = style({
	'@layer': {
		components: {
			alignItems: 'center',
			appearance: 'none',
			backgroundColor: 'transparent',
			backgroundImage: interactionStateBackgroundImage,
			borderBlockEnd: 0,
			borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			borderInline: 0,
			color: vars.color.foreground.secondary,
			columnGap: vars.space['4'],
			cursor: 'pointer',
			display: 'flex',
			fontFamily: vars.font.family.body,
			fontSize: vars.font.label.fontSize,
			fontWeight: vars.font.weight.label,
			inlineSize: '100%',
			justifyContent: 'center',
			lineHeight: vars.font.label.lineHeight,
			minBlockSize: vars.controlSize['40'],
			paddingBlock: vars.space['8'],
			transition: `${interactionStateTransitionProperty} ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}, color ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
			selectors: {
				'&:hover': {
					...interactionState('hover'),
					color: vars.color.foreground.primary,
				},
				'&:active': {
					...interactionState('pressed'),
				},
				'&:focus-visible': {
					outline: `2px solid ${vars.color.focus}`,
					outlineOffset: '-2px',
				},
			},
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
			},
		},
	},
});

export const toggleIcon = style({
	'@layer': {
		components: {
			transition: `transform ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
			'@media': {
				'(prefers-reduced-motion: reduce)': {
					transition: 'none',
				},
			},
		},
	},
});

export const toggleIconExpanded = style({
	'@layer': {
		components: {
			transform: 'rotate(180deg)',
		},
	},
});
