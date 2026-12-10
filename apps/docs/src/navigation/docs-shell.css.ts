import { vars } from '@luke-ui/react/theme';
import { interactionState } from '@luke-ui/react/utils';
import { createVar, keyframes, style } from '@vanilla-extract/css';
import { ARTICLE_MAX_INLINE_SIZE } from '../components/docs-article/article-size.js';
import {
	DOCS_SHELL_CONTAINER,
	docsSidebarMinInlineSize,
	docsTocMinInlineSize,
} from './docs-container-queries.js';
import { SIDEBAR_COLLAPSED_SELECTOR, SIDEBAR_MOTION_ATTRIBUTE } from './sidebar-prefs-shared.js';
import { SITE_HEADER_BLOCK_SIZE } from './site-header-size.js';

/** Narrow like a docs index. */
const SIDEBAR_INLINE_SIZE = '17rem';
const SIDEBAR_MOTION = '300ms ease-in-out';
const sidebarOffset = createVar();
/**
 * How far the panel's edge jumps when the sidebar toggles. `translate` is physical, so RTL flips
 * the sign.
 */
const panelShift = createVar();

/** The reading column: `ARTICLE_MAX_INLINE_SIZE` plus the article's inline padding at wide sizes. */
const ARTICLE_TRACK_INLINE_SIZE = `calc(${ARTICLE_MAX_INLINE_SIZE} + ${vars.space['32']} * 2)`;
const TOC_INLINE_SIZE = '16rem';

const whenCollapsed = `${SIDEBAR_COLLAPSED_SELECTOR} &`;

// A container cannot query itself, so the grid is its child. `clip` hides the panel sliding in from
// beyond the viewport edge. Unlike `hidden`, it leaves sticky descendants sticking to the viewport.
export const shellContainer = style({
	'@layer': {
		components: {
			containerName: DOCS_SHELL_CONTAINER,
			containerType: 'inline-size',
			overflowX: 'clip',
		},
	},
});

// Collapsing changes the grid tracks at once. The sidebar and panel then slide with `translate`, so
// no layout animates.
export const shell = style({
	'@layer': {
		components: {
			display: 'grid',
			gridTemplateAreas: '"header" "panel"',
			gridTemplateColumns: 'minmax(0, 1fr)',
			gridTemplateRows: 'auto minmax(0, 1fr)',
			minBlockSize: '100dvh',
			minInlineSize: 0,
			'@container': {
				[docsSidebarMinInlineSize]: {
					gridTemplateAreas: '"header header" "sidebar panel"',
					gridTemplateColumns: `${SIDEBAR_INLINE_SIZE} minmax(0, 1fr)`,
					selectors: {
						[whenCollapsed]: {
							gridTemplateColumns: `0 minmax(0, 1fr)`,
						},
					},
				},
			},
		},
	},
});

// The panel's edge jumps by the sidebar's width on a toggle, and this slides it from where it was.
// Only a reader's toggle sets `data-docs-sidebar-motion`, so a page that loads collapsed does not
// animate.
const panelSlideFrom = keyframes({
	from: { translate: `${panelShift} 0` },
	to: { translate: '0 0' },
});

const MOTION_ATTRIBUTE = `html[${SIDEBAR_MOTION_ATTRIBUTE}]`;
const MOTION_COLLAPSED = `${MOTION_ATTRIBUTE}[data-docs-sidebar="collapsed"]`;
const MOTION_EXPANDED = `${MOTION_ATTRIBUTE}:not([data-docs-sidebar="collapsed"])`;
const NEGATIVE_SIDEBAR_INLINE_SIZE = `calc(${SIDEBAR_INLINE_SIZE} * -1)`;

export const panel = style({
	'@layer': {
		components: {
			display: 'grid',
			gridArea: 'panel',
			gridTemplateAreas: '"main"',
			gridTemplateColumns: 'minmax(0, 1fr)',
			minInlineSize: 0,
			overflow: 'clip',
			'@container': {
				[docsSidebarMinInlineSize]: {
					selectors: {
						// Collapsing moves the panel's edge left, so it starts to the right. Expanding and RTL
						// each flip the sign.
						[`${MOTION_COLLAPSED} &`]: { vars: { [panelShift]: SIDEBAR_INLINE_SIZE } },
						[`${MOTION_EXPANDED} &`]: { vars: { [panelShift]: NEGATIVE_SIDEBAR_INLINE_SIZE } },
						[`${MOTION_COLLAPSED}:dir(rtl) &`]: {
							vars: { [panelShift]: NEGATIVE_SIDEBAR_INLINE_SIZE },
						},
						[`${MOTION_EXPANDED}:dir(rtl) &`]: { vars: { [panelShift]: SIDEBAR_INLINE_SIZE } },
					},
					'@media': {
						'(prefers-reduced-motion: no-preference)': {
							selectors: {
								[`${MOTION_ATTRIBUTE} &`]: { animation: `${panelSlideFrom} ${SIDEBAR_MOTION}` },
							},
						},
					},
				},
				// Fixed tracks, centred together, keep the contents a set gap after the article.
				[docsTocMinInlineSize]: {
					gridTemplateAreas: '"main toc"',
					gridTemplateColumns: `minmax(0, ${ARTICLE_TRACK_INLINE_SIZE}) ${TOC_INLINE_SIZE}`,
					justifyContent: 'center',
				},
			},
		},
	},
});

export const header = style({
	'@layer': {
		components: {
			gridArea: 'header',
		},
	},
});

export const sidebar = style({
	'@layer': {
		components: {
			alignSelf: 'start',
			blockSize: `calc(100dvh - ${SITE_HEADER_BLOCK_SIZE})`,
			borderInlineEnd: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
			display: 'none',
			flexDirection: 'column',
			gridArea: 'sidebar',
			insetBlockStart: SITE_HEADER_BLOCK_SIZE,
			position: 'sticky',
			// Over the panel, so a sidebar sliding past it is never painted under it.
			zIndex: 1,
			'@container': {
				[docsSidebarMinInlineSize]: {
					display: 'flex',
					inlineSize: SIDEBAR_INLINE_SIZE,
					opacity: 1,
					translate: '0 0',
					visibility: 'visible',
					transition: `translate ${SIDEBAR_MOTION}, opacity ${SIDEBAR_MOTION}, visibility 0s`,
					vars: { [sidebarOffset]: '-100%' },
					selectors: {
						'&:dir(rtl)': { vars: { [sidebarOffset]: '100%' } },
						[whenCollapsed]: {
							opacity: 0,
							translate: `${sidebarOffset} 0`,
							visibility: 'hidden',
							transition: `translate ${SIDEBAR_MOTION}, opacity ${SIDEBAR_MOTION}, visibility 0s 300ms`,
						},
					},
					'@media': {
						'(prefers-reduced-motion: reduce)': {
							translate: 'none',
							transition: 'opacity 100ms ease-in-out, visibility 0s',
							selectors: {
								[whenCollapsed]: {
									translate: 'none',
									transition: 'opacity 100ms ease-in-out, visibility 0s 100ms',
								},
							},
						},
					},
				},
			},
		},
	},
});

export const sidebarNav = style({
	'@layer': {
		components: {
			flex: '1 1 auto',
			minBlockSize: 0,
			overflowY: 'auto',
			overscrollBehavior: 'contain',
		},
	},
});

/** Nav link minimum block size. The drawer raises it to touch-target size. */
export const navLinkMinBlockSize = createVar();

/** Hover, current, and focus styles for docs nav links. Layout lives on Box. */
export const navLink = style({
	'@layer': {
		components: {
			color: vars.color.foreground.secondary,
			fontSize: vars.font.label.fontSize,
			lineHeight: vars.font.label.lineHeight,
			textDecoration: 'none',
			selectors: {
				'&:hover': {
					...interactionState('hover'),
					color: vars.color.foreground.primary,
				},
				// Inset the global ring so the scrolling sidebar doesn't clip it.
				'&:focus-visible': {
					outlineOffset: '-2px',
				},
				'&[aria-current="page"]': {
					backgroundColor: vars.color.background.neutral.subtle,
					color: vars.color.foreground.primary,
					fontWeight: vars.font.weight.emphasis,
					'@media': {
						// Forced colours drop the fill, so underline marks the current page instead.
						'(forced-colors: active)': {
							textDecoration: 'underline',
						},
					},
				},
			},
		},
	},
});
