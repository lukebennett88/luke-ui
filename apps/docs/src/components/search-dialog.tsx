import { Button } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { Kbd } from '@luke-ui/react/kbd';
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
	const { results, status } = useDocsSearchResults(search);
	const router = useRouter();
	const hasResults = results.length > 0;
	const rows = toRows(results);
	const statusMessage: string = (() => {
		if (status === 'error') return 'Search is unavailable.';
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
		<div className={styles.panelFieldShell}>
			<div className={styles.autocomplete}>
				<Autocomplete inputValue={search} onInputChange={setSearch}>
					<div className={styles.inputRow}>
						<SearchField
							aria-label="Search documentation"
							autoComplete="off"
							// Focus the search field when the modal opens.
							// oxlint-disable-next-line jsx-a11y/no-autofocus
							autoFocus
							className={styles.field}
						>
							<Icon className={styles.searchIcon} name="search" />
							<Input className={styles.input} enterKeyHint="search" placeholder="Search the docs" />
						</SearchField>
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
					</div>
					<div className={styles.panelResultsRegion}>
						{/* Static empty copy: embedding the query would re-announce on every keystroke. */}
						<Text
							className={hasResults ? styles.statusHidden : styles.empty}
							color="secondary"
							elementType="p"
							role="status"
							typography="caption"
						>
							{statusMessage}
						</Text>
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
					</div>
				</Autocomplete>
			</div>
		</div>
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

/** A page: its title with the match highlighted, and where it sits in the docs. */
function PageResultBody({ page, query }: { page: SearchPageResult; query: string }) {
	return (
		<>
			<span className={styles.pageTitle}>
				<Segments segments={highlightMatches(page.title, query)} />
			</span>
			{page.breadcrumbs.length > 0 ? (
				<span className={styles.breadcrumbs}>
					{page.breadcrumbs.map((part, index) => (
						<span className={styles.breadcrumb} key={part}>
							{index > 0 ? (
								<Icon className={styles.breadcrumbChevron} name="chevronRight" size="xsmall" />
							) : null}
							{part}
						</span>
					))}
				</span>
			) : null}
		</>
	);
}

/**
 * A heading hit shows its text. A body hit shows the section it sits under and a short snippet
 * around the match.
 */
function HitResultBody({ hit, query }: { hit: SearchResultHit; query: string }) {
	if (hit.kind === 'heading') {
		return (
			<>
				<span aria-hidden="true" className={styles.headingHash}>
					#
				</span>
				<span className={styles.hitTitle}>
					<Segments segments={highlightMatches(hit.text, query)} />
				</span>
			</>
		);
	}

	return (
		<span className={styles.hitText}>
			{hit.section ? <span className={styles.hitSection}>{hit.section}</span> : null}
			<span className={styles.snippet}>
				<Segments segments={createSnippet(hit.text, query)} />
			</span>
		</span>
	);
}

function isExternalUrl(url: string) {
	return EXTERNAL_URL_PATTERN.test(url);
}
