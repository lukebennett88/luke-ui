import { vars } from '@luke-ui/react/theme';
import { globalStyle, style } from '@vanilla-extract/css';

globalStyle('html', {
	fontSize: '87.5%',
});

globalStyle('html[data-font-size="small"]', {
	fontSize: '81.25%',
});

globalStyle('html[data-font-size="large"]', {
	fontSize: '100%',
});

globalStyle('html, body, #root', {
	blockSize: '100%',
	overflow: 'hidden',
});

globalStyle('html, body', {
	inset: 0,
	position: 'fixed',
	inlineSize: '100%',
});

globalStyle('body', {
	background: vars.color.background.surface.subdued,
	caretColor: vars.color.background.accent.solid.rest,
	color: vars.color.foreground.primary,
	margin: 0,
});

globalStyle('::selection', {
	background: vars.color.background.accent.solid.rest,
	color: vars.color.foreground.accent.onSolid,
});

globalStyle(
	':root[data-pointer-cursor="false"] :is(button, a, [role="button"], [role="menuitem"], [role="option"], label)',
	{
		cursor: 'default',
	},
);

globalStyle(
	':root[data-pointer-cursor="true"] :is(button, a, [role="button"], [role="menuitem"], [role="option"], label):not(:disabled, [data-disabled], [aria-disabled="true"])',
	{
		cursor: 'pointer',
	},
);

// Unlayered, so this beats Luke UI's layered text Link styles. `:where()` keeps the specificity at
// `a`, so a link that is not a text link opts out with a class that sets `text-decoration`.
globalStyle(':where(:root[data-underline-links="true"]) a', {
	textDecoration: 'underline',
	textUnderlineOffset: '0.2em',
});

/** Opts `Link appearance="button"` out, because Luke UI's own `none` is layered and loses. */
export const buttonLink = style({ textDecoration: 'none' });
