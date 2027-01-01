import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { Kbd } from '@luke-ui/react/kbd';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { cx } from '@luke-ui/react/utils';
import { useRouter } from '@tanstack/react-router';
import type { NavigateOptions } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { RouterProvider } from 'react-aria-components';
import { Autocomplete } from 'react-aria-components/Autocomplete';
import { Dialog } from 'react-aria-components/Dialog';
import { Input } from 'react-aria-components/Input';
import { Menu, MenuItem } from 'react-aria-components/Menu';
import { Modal, ModalOverlay } from 'react-aria-components/Modal';
import { SearchField } from 'react-aria-components/SearchField';
import { useDocsSearchResults } from './search-client.js';
import { createSnippet, highlightMatches } from './search-content.js';
import type { SnippetSegment } from './search-content.js';
import type { SearchPageResult, SearchResultHit } from './search-ranking.js';
import * as styles from './search.css.js';

interface DocsSearchDialogProps {
	isOpen: boolean;
	onOpenChange: (isOpen: boolean) => void;
}

const EXTERNAL_URL_PATTERN = /^https?:\/\//;

export function DocsSearchDialog({ isOpen, onOpenChange }: DocsSearchDialogProps) {
	const [search, setSearch] = useState('');
	const { results, status } = useDocsSearchResults(search, isOpen);
	const router = useRouter();
	const hasResults = results.length > 0;
	const rows = toRows(results);
	const statusMessage: string = (() => {
		if (status === 'error') return 'Search is unavailable. Try refreshing the page.';
		if (status === 'loading') return 'Searching…';
		if (status === 'idle') return 'Type to search the docs.';
		if (!hasResults) return 'No results found.';
		return `${results.length} ${results.length === 1 ? 'page' : 'pages'}`;
	})();

	const close = useCallback(() => {
		onOpenChange(false);
		setSearch('');
	}, [onOpenChange]);

	// A native `type="search"` input clears its own value on Escape before the dialog sees the key,
	// so a capture listener is what closes the dialog in one press.
	useEffect(() => {
		if (!isOpen) return;
		function onKeyDown(event: KeyboardEvent) {
			if (event.key === 'Escape' && !event.isComposing) {
				event.preventDefault();
				close();
				event.stopPropagation();
			}
		}
		document.addEventListener('keydown', onKeyDown, { capture: true });
		return () => document.removeEventListener('keydown', onKeyDown, { capture: true });
	}, [isOpen, close]);

	const field = (
		// A managed surface, so the close Button and Kbd paint against the panel, not the page.
		<Box
			backgroundColor="surface.raised"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			boxShadow="floating"
			display="flex"
			flexDirection="column"
			inlineSize="100%"
			minBlockSize="0"
			overflow="hidden"
			style={{ maxBlockSize: 'min(70dvh, 40rem)' }}
		>
			<Stack flexGrow="1" minBlockSize="0">
				<Autocomplete inputValue={search} onInputChange={setSearch}>
					{/* The rails centre on the input's first line, so the icon and the Esc key stay level with
					    the text however tall the close Button is. */}
					<Lockup className={styles.inputRow} gap="space.12">
						<LockupRail className={styles.searchIcon}>
							<Icon name="search" />
						</LockupRail>
						<LockupBody>
							<SearchField
								aria-label="Search documentation"
								autoComplete="off"
								// Focus the search field when the modal opens.
								// oxlint-disable-next-line jsx-a11y/no-autofocus
								autoFocus
							>
								<Input
									className={styles.input}
									enterKeyHint="search"
									placeholder="Search the docs"
								/>
							</SearchField>
						</LockupBody>
						<LockupRail>
							<Button
								aria-label="Close search"
								className={styles.close}
								onPress={close}
								prominence="low"
								size="small"
							>
								<Kbd className={styles.closeKey}>Esc</Kbd>
								<Icon className={styles.closeIcon} name="close" />
							</Button>
						</LockupRail>
					</Lockup>
					<Box
						borderBlockStartWidth="thin"
						borderColor="decorative"
						borderStyle="solid"
						borderWidth="none"
						display="flex"
						flexDirection="column"
						minBlockSize="0"
						overflow="hidden"
						paddingBlockEnd="space.8"
						style={{ maxBlockSize: 'min(calc(70dvh - 3rem), 36rem)' }}
					>
						{/* Static empty copy: embedding the query would re-announce on every keystroke. */}
						<Box
							paddingBlock={hasResults ? '0' : 'space.24'}
							paddingInline={hasResults ? '0' : 'space.16'}
						>
							{/* With results showing, the list says everything, so only assistive technology
							    reads the count. */}
							<Text
								color="secondary"
								elementType="p"
								isVisuallyHidden={hasResults}
								role="status"
								textAlign="center"
								typography="caption"
							>
								{statusMessage}
							</Text>
						</Box>
						<Menu
							aria-busy={status === 'loading' || undefined}
							aria-label="Search results"
							className={styles.results}
							onAction={close}
						>
							{rows.map((row) => (
								<MenuItem
									className={cx(
										styles.result,
										row.kind === 'page' ? styles.pageResult : styles.hitResult,
									)}
									href={row.url}
									id={row.id}
									isDisabled={status === 'loading'}
									key={row.id}
									textValue={row.textValue}
								>
									{row.kind === 'page' ? (
										<PageResultBody page={row.page} query={search} />
									) : (
										<HitResultBody hit={row.hit} query={search} />
									)}
								</MenuItem>
							))}
						</Menu>
					</Box>
				</Autocomplete>
			</Stack>
		</Box>
	);

	return (
		<ModalOverlay
			className={styles.overlay}
			isDismissable
			isOpen={isOpen}
			onOpenChange={(nextOpen) => (nextOpen ? onOpenChange(true) : close())}
		>
			<Modal className={styles.modalPassThrough}>
				<div className={styles.panel}>
					<Dialog aria-label="Search documentation" className={styles.dialog}>
						<RouterProvider
							navigate={(href) => void router.navigate({ href })}
							useHref={(href) => {
								if (isExternalUrl(href)) return href;
								// buildLocation accepts href at runtime but its type omits it.
								const location = router.buildLocation({ href } as NavigateOptions);
								return router.history.createHref(location.publicHref);
							}}
						>
							{field}
						</RouterProvider>
					</Dialog>
				</div>
			</Modal>
		</ModalOverlay>
	);
}

type ResultRow =
	| { id: string; kind: 'page'; page: SearchPageResult; textValue: string; url: string }
	| { hit: SearchResultHit; id: string; kind: 'hit'; textValue: string; url: string };

/** Flattens pages and their hits into the menu's rows, each page followed by its hits. */
function toRows(pages: ReadonlyArray<SearchPageResult>): Array<ResultRow> {
	const rows: Array<ResultRow> = [];
	for (const page of pages) {
		rows.push({
			id: JSON.stringify(['page', page.id]),
			kind: 'page',
			page,
			textValue: page.title,
			url: page.url,
		});
		for (const hit of page.hits) {
			rows.push({
				hit,
				id: JSON.stringify(['hit', page.id, hit.url, hit.text]),
				kind: 'hit',
				textValue: hit.text,
				url: hit.url,
			});
		}
	}
	return rows;
}

/** Renders text segments, wrapping each match in a `<mark>`. Never uses `dangerouslySetInnerHTML`. */
function Segments({ segments }: { segments: ReadonlyArray<SnippetSegment> }) {
	return (
		<>
			{segments.map((segment, index) =>
				segment.isMatch ? (
					<mark className={styles.highlight} key={index}>
						{segment.text}
					</mark>
				) : (
					segment.text
				),
			)}
		</>
	);
}

/**
 * A page: its title with the match highlighted, and where it sits in the docs. The breadcrumbs
 * share the title's first baseline, so `railAlignment="center"` only drops the cap-height
 * centring, which suits an icon but would put a smaller line of text off the title's baseline.
 */
function PageResultBody({ page, query }: { page: SearchPageResult; query: string }) {
	return (
		<Lockup className={styles.pageLockup} elementType="span" gap="space.8" railAlignment="center">
			<LockupBody className={styles.pageTitle}>
				<Segments segments={highlightMatches(page.title, query)} />
			</LockupBody>
			{page.breadcrumbs.length > 0 ? (
				<LockupRail className={styles.breadcrumbs}>
					{page.breadcrumbs.map((part, index) => (
						<Lockup className={styles.breadcrumb} elementType="span" gap="space.4" key={part}>
							{index > 0 ? (
								<LockupRail>
									<Icon className={styles.breadcrumbChevron} name="chevronRight" size="xsmall" />
								</LockupRail>
							) : null}
							<LockupBody>{part}</LockupBody>
						</Lockup>
					))}
				</LockupRail>
			) : null}
		</Lockup>
	);
}

/**
 * A heading hit shows its text after a `#`. A body hit shows the section it sits under and a
 * short snippet around the match, set in the same column as a heading hit's text.
 */
function HitResultBody({ hit, query }: { hit: SearchResultHit; query: string }) {
	if (hit.kind === 'heading') {
		return (
			<Lockup elementType="span" gap="space.8" railAlignment="center" className={styles.hitLockup}>
				<LockupRail aria-hidden="true" className={styles.headingHash}>
					#
				</LockupRail>
				<LockupBody className={styles.hitTitle}>
					<Segments segments={highlightMatches(hit.text, query)} />
				</LockupBody>
			</Lockup>
		);
	}

	return (
		<Stack
			className={styles.hitText}
			elementType="span"
			flexBasis="0"
			flexGrow="1"
			flexShrink="1"
			gap="space.4"
			minInlineSize="0"
		>
			{/* `slot={null}` keeps each Text from becoming the item's label, which would drop the rest of
			    the result from its accessible name. */}
			{hit.section ? (
				<Text color="primary" fontWeight="label" shouldInheritFont slot={null}>
					{hit.section}
				</Text>
			) : null}
			<Text lineClamp={2} shouldInheritFont slot={null}>
				<Segments segments={createSnippet(hit.text, query)} />
			</Text>
		</Stack>
	);
}

function isExternalUrl(url: string) {
	return EXTERNAL_URL_PATTERN.test(url);
}
