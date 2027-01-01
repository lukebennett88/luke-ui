import { breakpoints, vars } from '@luke-ui/react/theme';
import { pxToRem } from '@luke-ui/react/utils';
import { style } from '@vanilla-extract/css';

// Rows sit inside `Container`, which is a size container, so an unnamed query would measure it. The
// name lets them follow the shell instead.
const settingsShellContainer = 'settings-shell';
const shellBelowBp768 = `${settingsShellContainer} (inline-size < ${breakpoints.bp768}px)`;
const avatarSize = pxToRem(34);

export const shell = style({
	containerName: settingsShellContainer,
	containerType: 'inline-size',
});

/** Applies while focused. `VisuallyHidden` hides the link the rest of the time. */
export const skipLink = style({
	background: vars.color.background.surface.raised,
	color: vars.color.foreground.primary,
	insetBlockStart: vars.space['8'],
	insetInlineStart: vars.space['8'],
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['12'],
	position: 'absolute',
	textDecoration: 'none',
	zIndex: 100,
});

export const navLink = style({
	alignItems: 'center',
	borderRadius: vars.radius.control,
	color: vars.color.foreground.secondary,
	display: 'flex',
	gap: vars.space['8'],
	lineHeight: 1.35,
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['8'],
	selectors: {
		'&:hover': {
			background: `color-mix(in oklab, ${vars.color.foreground.primary} 6%, transparent)`,
			color: vars.color.foreground.primary,
		},
		'&[aria-current="page"]': {
			background: `color-mix(in oklab, ${vars.color.foreground.primary} 8%, transparent)`,
			color: vars.color.foreground.primary,
			fontWeight: vars.font.weight.label,
		},
	},
	textDecoration: 'none',
});

export const menuNavLink = style([
	navLink,
	{
		borderRadius: vars.radius.control,
		color: vars.color.foreground.primary,
		minBlockSize: '44px',
		paddingBlock: vars.space['8'],
		paddingInline: vars.space['8'],
		selectors: {
			'&:hover': {
				background: `color-mix(in oklab, ${vars.color.foreground.primary} 5%, transparent)`,
			},
			'&[aria-current="page"]': {
				background: `color-mix(in oklab, ${vars.color.foreground.primary} 8%, transparent)`,
				fontWeight: vars.font.weight.label,
			},
		},
	},
]);

export const settingsRow = style({
	'@container': {
		[shellBelowBp768]: {
			flexWrap: 'wrap',
		},
	},
	alignItems: 'center',
	borderBlockEnd: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	display: 'flex',
	gap: vars.space['12'],
	paddingBlock: vars.space['12'],
	paddingInline: vars.space['16'],
	selectors: {
		'&:last-child': {
			borderBlockEnd: 'none',
		},
	},
});

export const rowControl = style({
	'@container': {
		[shellBelowBp768]: {
			flexBasis: '100%',
			flexGrow: 1,
			flexShrink: 1,
			justifyContent: 'flex-start',
		},
	},
});

export const avatar = style({
	alignItems: 'center',
	background: `color-mix(in oklab, ${vars.color.foreground.primary} 10%, transparent)`,
	blockSize: avatarSize,
	border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	borderRadius: vars.radius.full,
	display: 'inline-flex',
	flexShrink: 0,
	inlineSize: avatarSize,
	justifyContent: 'center',
	objectFit: 'cover',
});

export const avatarButton = style({
	appearance: 'none',
	background: 'none',
	blockSize: avatarSize,
	border: 'none',
	borderRadius: vars.radius.full,
	display: 'inline-flex',
	flexShrink: 0,
	inlineSize: avatarSize,
	minBlockSize: 0,
	minInlineSize: 0,
	overflow: 'hidden',
	padding: 0,
	paddingBlock: 0,
	paddingInline: 0,
	position: 'relative',
});

export const avatarOverlay = style({
	alignItems: 'center',
	background: 'color-mix(in oklab, black 45%, transparent)',
	borderRadius: vars.radius.full,
	color: vars.color.foreground.neutral.onSolid,
	display: 'flex',
	inset: 0,
	justifyContent: 'center',
	opacity: 0,
	pointerEvents: 'none',
	position: 'absolute',
	transition: `opacity ${vars.motion.feedback.duration} ${vars.motion.feedback.easing}`,
	'@media': {
		'(prefers-reduced-motion: reduce)': {
			transition: 'none',
		},
	},
	selectors: {
		[`${avatarButton}:hover &`]: {
			opacity: 1,
		},
		[`${avatarButton}[data-hovered] &`]: {
			opacity: 1,
		},
		[`${avatarButton}[data-focus-visible] &`]: {
			opacity: 1,
		},
		[`${avatarButton}[data-pending] &`]: {
			opacity: 0,
		},
	},
});

export const menuPopover = style({
	background: vars.color.background.surface.raised,
	border: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
	borderRadius: vars.radius.surface,
	boxShadow: vars.shadow.floating,
	fontFamily: vars.font.family.body,
	minInlineSize: '11rem',
	overflow: 'auto',
	paddingBlock: vars.space['4'],
	zIndex: 20,
});

export const menu = style({
	outline: 'none',
	padding: 0,
});

export const menuItem = style({
	alignItems: 'center',
	color: vars.color.foreground.primary,
	cursor: 'default',
	display: 'flex',
	gap: vars.space['8'],
	outline: 'none',
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['12'],
	selectors: {
		'&[data-disabled]': {
			opacity: vars.interaction.disabledOpacity,
		},
		'&[data-focused]': {
			background: `color-mix(in oklab, ${vars.color.foreground.primary} 8%, transparent)`,
		},
	},
});

export const profileTextField = style({
	'@container': {
		[shellBelowBp768]: {
			inlineSize: '100%',
			minInlineSize: 0,
		},
	},
	minInlineSize: '8.5rem',
});

export const profileFieldShell = style({
	'@container': {
		[shellBelowBp768]: {
			flexWrap: 'wrap',
		},
	},
	alignItems: 'center',
	display: 'flex',
	gap: vars.space['12'],
	inlineSize: '100%',
	minInlineSize: 0,
});

export const profileTextFieldControl = style({
	'@container': {
		[shellBelowBp768]: {
			inlineSize: '100%',
		},
	},
});

export const settingsSelect = style({
	'@container': {
		[shellBelowBp768]: {
			inlineSize: '100%',
			minInlineSize: 0,
		},
	},
	maxInlineSize: '100%',
	minInlineSize: '8.5rem',
});
