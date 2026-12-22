import { Box } from '@luke-ui/react/box';
import { Grid } from '@luke-ui/react/grid';
import { Icon } from '@luke-ui/react/icon';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { useRouterState } from '@tanstack/react-router';
import { flattenTree } from 'fumadocs-core/page-tree';
import type { Folder, Item, Root } from 'fumadocs-core/page-tree';
import type { CSSProperties, ReactNode } from 'react';
import { findPagePath, isNavLink, normalisePathname } from '../../lib/page-section.js';
import { DocsCardLink } from '../docs-card.js';
import * as styles from './docs-article.css.js';

/**
 * Links to the pages before and after the current one. The order is the sidebar order within the
 * section that contains the page, so a section's index page comes first.
 */
export function DocsPager({ tree }: { tree: Root }) {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const { next, previous } = findNeighbours(tree, pathname);

	if (!previous && !next) return null;

	return (
		<Box
			elementType="footer"
			marginBlockStart="space.64"
			paddingBlockStart="space.32"
			style={footerRule}
		>
			<Grid
				aria-label="Pagination"
				columns="repeat(auto-fit, minmax(min(100%, 16rem), 1fr))"
				elementType="nav"
				gap="space.16"
			>
				{previous ? <PagerLink direction="previous" page={previous} /> : null}
				{next ? <PagerLink direction="next" page={next} /> : null}
			</Grid>
		</Box>
	);
}

const footerRule = {
	borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
} as const satisfies CSSProperties;

function findNeighbours(tree: Root, pathname: string): { next?: Item; previous?: Item } {
	const url = normalisePathname(pathname);
	const path = findPagePath(tree, url);
	if (!path) return {};

	const section = path.findLast(
		(node): node is Folder => node.type === 'folder' && node.root === true,
	);
	const pages = flattenTree(section ? [section] : tree.children).filter((page) => !page.external);
	const index = pages.findIndex((page) => normalisePathname(page.url) === url);
	const next = pages[index + 1];
	const previous = pages[index - 1];
	return {
		next: next && linkedPage(tree, next),
		previous: previous && linkedPage(tree, previous),
	};
}

/** A navigation link has no description, so the pager shows the page it points at. */
function linkedPage(tree: Root, item: Item): Item {
	if (!isNavLink(item)) return item;
	const target = findPagePath(tree, item.url)?.at(-1);
	return target?.type === 'page' ? target : item;
}

type PagerDirection = 'next' | 'previous';

const pagerDirection = {
	previous: {
		align: 'start',
		chevron: 'chevronLeft',
		fallbackDescription: 'Previous Page',
	},
	next: {
		align: 'end',
		chevron: 'chevronRight',
		fallbackDescription: 'Next Page',
	},
} as const satisfies Record<
	PagerDirection,
	{
		align: 'end' | 'start';
		chevron: 'chevronLeft' | 'chevronRight';
		fallbackDescription: string;
	}
>;

function PagerLink({ direction, page }: { direction: PagerDirection; page: Item }) {
	const { align, fallbackDescription } = pagerDirection[direction];
	const description: string = (() => {
		if (typeof page.description === 'string' && page.description.length > 0) {
			return page.description;
		}
		return fallbackDescription;
	})();

	return (
		<DocsCardLink align={align} href={page.url}>
			<Stack gap="space.12" minInlineSize="0">
				<PagerTitle direction={direction} name={page.name} />
				<Text
					color="secondary"
					elementType="div"
					fontWeight="body"
					lineClamp={1}
					textAlign={align}
					typography="label"
				>
					{description}
				</Text>
			</Stack>
		</DocsCardLink>
	);
}

function PagerTitle({ direction, name }: { direction: PagerDirection; name: ReactNode }) {
	const chevron = (
		<LockupRail>
			<Icon className={styles.pagerIcon} name={pagerDirection[direction].chevron} size="xsmall" />
		</LockupRail>
	);

	return (
		<Text
			elementType="div"
			fontWeight="label"
			style={
				direction === 'next'
					? { marginInlineStart: 'auto', maxInlineSize: '100%', width: 'fit-content' }
					: undefined
			}
			typography="label"
		>
			<Lockup gap="space.8">
				{direction === 'previous' && chevron}
				<LockupBody>
					<Text elementType="span" shouldInheritFont>
						{name}
					</Text>
				</LockupBody>
				{direction === 'next' && chevron}
			</Lockup>
		</Text>
	);
}
