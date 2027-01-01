import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { IconButton } from '@luke-ui/react/icon-button';
import { IconLink } from '@luke-ui/react/icon-link';
import { cx } from '@luke-ui/react/utils';
import { useLinkProps, useRouterState } from '@tanstack/react-router';
import type { Root } from 'fumadocs-core/page-tree';
import { useSyncExternalStore } from 'react';
import { AppearancePopover } from '../appearance/appearance-popover.js';
import { DocsLink } from '../components/docs-link.js';
import { GithubMark } from '../components/github-mark.js';
import { DocsSearchPill, DocsSearchTrigger } from '../components/search.js';
import { GITHUB_REPO_URL } from '../lib/github.js';
import { SITE_HEADER_ID } from './docs-container-queries.js';
import { SidebarIcon } from './sidebar-icon.js';
import {
	getIsSidebarCollapsedSnapshot,
	getServerIsSidebarCollapsedSnapshot,
	subscribeToSidebarPref,
	writeIsSidebarCollapsed,
} from './sidebar-prefs.js';
import { getActiveSiteDestination, siteDestinations } from './site-destinations.js';
import { SiteDrawer } from './site-drawer.js';
import * as styles from './site-header.css.js';

/** The `id` of the docs sidebar, which the sidebar toggle controls. */
export const DOCS_SIDEBAR_ID = 'docs-sidebar';

interface SiteHeaderProps {
	className?: string;
	/** Leaves every destination inactive, for a page that belongs to none, such as the 404 page. */
	hideActiveDestination?: boolean;
	/** The docs sidebar's tree. Passing it adds the sidebar toggle and puts the tree in the drawer. */
	tree?: Root;
}

/** The header every page shares. It is the `site-header` container. */
export function SiteHeader({ className, hideActiveDestination = false, tree }: SiteHeaderProps) {
	return (
		<Box
			backgroundColor="surface.base"
			className={cx(styles.header, className)}
			elementType="header"
			id={SITE_HEADER_ID}
		>
			<div className={styles.row} data-site-header-row="">
				{/* Wider than the links' own gap, so the wordmark does not read as a fourth destination. */}
				<Cluster flexWrap="nowrap" gap="space.24" minInlineSize="0">
					<SiteWordmark />
					<SiteDestinations hideActiveDestination={hideActiveDestination} />
				</Cluster>
				{/* The toggle sits with the actions, so it never moves the nav. */}
				<div className={styles.actions}>
					{tree ? <SidebarToggle /> : null}
					<DocsSearchPill className={cx(styles.searchPill, styles.transitionItem.search)} />
					<DocsSearchTrigger className={cx(styles.searchIcon, styles.transitionItem.searchIcon)} />
					<AppearancePopover className={styles.transitionItem.theme} />
					<IconLink
						aria-label="GitHub repository"
						className={cx(styles.desktopOnly, styles.transitionItem.github)}
						href={GITHUB_REPO_URL}
						icon={<GithubMark />}
						prominence="low"
						rel="noreferrer noopener"
						size="medium"
						target="_blank"
					/>
					<SiteDrawer
						className={cx(
							tree ? styles.menuTriggerWithSidebar : styles.menuTrigger,
							styles.transitionItem.menu,
						)}
						tree={tree}
					/>
				</div>
			</div>
		</Box>
	);
}

function SiteDestinations({ hideActiveDestination }: { hideActiveDestination: boolean }) {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const activeDestination = hideActiveDestination ? undefined : getActiveSiteDestination(pathname);

	return (
		<nav aria-label="Site" className={styles.destinations}>
			{siteDestinations.map((destination) => (
				<DestinationLink
					destination={destination}
					isActive={destination === activeDestination}
					key={destination.url}
				/>
			))}
		</nav>
	);
}

function DestinationLink({
	destination,
	isActive,
}: {
	destination: (typeof siteDestinations)[number];
	isActive: boolean;
}) {
	// Docs links to `/docs/installation` but is current on every `/docs/*` page, which TanStack's
	// active matching cannot express.
	return (
		<DocsLink
			activeOptions={{ exact: true }}
			aria-current={isActive ? 'page' : undefined}
			className={cx(
				styles.destination,
				styles.destinationTransition[destination.label],
				isActive && styles.activeDestination,
			)}
			to={destination.url}
		>
			<span aria-hidden="true" className={styles.destinationWidth}>
				{destination.label}
			</span>
			<span className={styles.destinationLabel}>{destination.label}</span>
		</DocsLink>
	);
}

// A raw `<a>`, because RAC's `Link` rejects the DOM handlers `useLinkProps` returns. Home is never
// marked current, so `aria-current` and `data-status` are cleared.
function SiteWordmark() {
	const linkProps = useLinkProps({ to: '/' });
	return (
		<a
			{...linkProps}
			aria-current={undefined}
			className={cx(styles.wordmark, styles.transitionItem.wordmark)}
			data-status={undefined}
		>
			Luke UI
		</a>
	);
}

function SidebarToggle() {
	const isCollapsed = useSyncExternalStore(
		subscribeToSidebarPref,
		getIsSidebarCollapsedSnapshot,
		getServerIsSidebarCollapsedSnapshot,
	);

	return (
		<IconButton
			aria-controls={DOCS_SIDEBAR_ID}
			aria-expanded={!isCollapsed}
			aria-label={isCollapsed ? 'Show sidebar' : 'Hide sidebar'}
			className={cx(styles.sidebarToggle, styles.transitionItem.sidebarToggle)}
			icon={<SidebarIcon className={styles.sidebarIcon} />}
			onPress={({ pointerType }) =>
				writeIsSidebarCollapsed(
					!isCollapsed,
					pointerType === 'mouse' || pointerType === 'touch' || pointerType === 'pen',
				)
			}
			prominence="low"
			size="medium"
		/>
	);
}
