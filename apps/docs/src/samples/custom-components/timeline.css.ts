import { vars } from '@luke-ui/react/theme';
import { style, styleVariants } from '@vanilla-extract/css';

const { background, border, foreground } = vars.color;

const markerSize = vars.space['24'];
// Centres the marker on the first line of text.
const markerOffset = `calc((1lh - ${markerSize}) / 2)`;

export const timeline = style({
	listStyle: 'none',
	margin: 0,
	padding: 0,
});

export const step = style({
	selectors: {
		'&:not(:last-child)': { paddingBlockEnd: vars.space['24'] },
	},
	position: 'relative',
});

const contentBase = style({
	paddingInlineStart: `calc(${markerSize} + ${vars.space['12']})`,
	selectors: {
		// The line to the next marker.
		[`${step}:not(:last-child) > &::after`]: {
			borderInlineStart: `${vars.borderWidth.thick} solid ${border.decorative}`,
			content: '',
			insetBlockEnd: `calc(-1 * ${markerOffset})`,
			insetBlockStart: `calc(${markerOffset} + ${markerSize})`,
			insetInlineStart: `calc((${markerSize} - ${vars.borderWidth.thick}) / 2)`,
			position: 'absolute',
		},
	},
});

export const content = styleVariants({
	completed: [
		contentBase,
		{
			selectors: {
				[`${step}:not(:last-child) > &::after`]: { borderColor: border.accent.strong },
			},
		},
	],
	current: [contentBase],
	upcoming: [contentBase],
});

const markerBase = style({
	alignItems: 'center',
	blockSize: markerSize,
	borderRadius: vars.radius.full,
	borderStyle: 'solid',
	display: 'flex',
	inlineSize: markerSize,
	insetBlockStart: markerOffset,
	insetInlineStart: 0,
	justifyContent: 'center',
	position: 'absolute',
});

// Each marker has its own shape, so colour is not the only sign of a step's state.
export const marker = styleVariants({
	completed: [
		markerBase,
		{
			backgroundColor: background.accent.solid.rest,
			borderColor: border.accent.strong,
			borderWidth: vars.borderWidth.thin,
			color: foreground.accent.onSolid,
		},
	],
	current: [markerBase, { borderColor: border.accent.strong, borderWidth: vars.space['4'] }],
	upcoming: [markerBase, { borderColor: border.control.rest, borderWidth: vars.borderWidth.thin }],
});
