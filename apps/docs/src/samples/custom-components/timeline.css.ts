import { vars } from '@luke-ui/react/theme';
import { style } from '@vanilla-extract/css';

const markerSize = vars.space['12'];
// Centres the marker on the first line of text.
const markerOffset = `calc((1lh - ${markerSize}) / 2)`;

export const timeline = style({
	listStyle: 'none',
	margin: 0,
	padding: 0,
});

export const step = style({
	paddingInlineStart: vars.space['24'],
	position: 'relative',
	selectors: {
		'&:not(:last-child)': { paddingBlockEnd: vars.space['24'] },
		// The marker.
		'&::before': {
			blockSize: markerSize,
			border: `${vars.borderWidth.thick} solid ${vars.color.border.accent.strong}`,
			borderRadius: vars.radius.full,
			content: '',
			inlineSize: markerSize,
			insetBlockStart: markerOffset,
			insetInlineStart: 0,
			position: 'absolute',
		},
		// The line to the next marker.
		'&:not(:last-child)::after': {
			borderInlineStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			content: '',
			insetBlockEnd: `calc(-1 * ${markerOffset})`,
			insetBlockStart: `calc(${markerOffset} + ${markerSize})`,
			insetInlineStart: `calc(${markerSize} / 2)`,
			position: 'absolute',
		},
	},
});
