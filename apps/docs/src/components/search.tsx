import { Icon } from '@luke-ui/react/icon';
import { IconButton } from '@luke-ui/react/icon-button';
import { Kbd } from '@luke-ui/react/kbd';
import { cx } from '@luke-ui/react/utils';
import {
	createContext,
	use,
	useCallback,
	useEffect,
	useMemo,
	useState,
	useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';
import { Button } from 'react-aria-components/Button';
import { flushSync } from 'react-dom';
import { DocsSearchDialog } from './search-dialog.js';
import * as styles from './search.css.js';

interface SearchContextValue {
	isOpen: boolean;
	openSearch: () => void;
	setSearchOpen: (isOpen: boolean) => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

function isEditable(target: EventTarget | null) {
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable ||
			['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
			target.closest('[contenteditable="true"]') !== null)
	);
}

export function DocsSearchProvider({ children }: { children: ReactNode }) {
	const [isOpen, setSearchOpen] = useState(false);

	const openSearch = useCallback(() => {
		// iOS raises the keyboard only when `focus()` runs inside the gesture, so every open commits
		// synchronously rather than in a transition, which would commit too late.
		flushSync(() => setSearchOpen(true));
	}, []);

	useEffect(() => {
		function onKeyDown(event: KeyboardEvent) {
			if (
				event.key.toLowerCase() !== 'k' ||
				!(event.metaKey || event.ctrlKey) ||
				isEditable(event.target)
			)
				return;
			event.preventDefault();
			openSearch();
		}
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [openSearch]);

	const contextValue = useMemo<SearchContextValue>(
		() => ({
			isOpen,
			openSearch,
			setSearchOpen,
		}),
		[isOpen, openSearch, setSearchOpen],
	);

	return (
		<SearchContext value={contextValue}>
			{children}
			<DocsSearchDialog isOpen={isOpen} onOpenChange={setSearchOpen} />
		</SearchContext>
	);
}

function getIsMacKeyboardPlatformSnapshot() {
	return /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}

/**
 * The key that opens search with `K`: `⌘` or `Ctrl`. The platform is unknown until hydration, so
 * this is `null` until then, and a line that shows it stays hidden rather than swapping its
 * modifier in view.
 */
export function useSearchShortcutModifier() {
	return useSyncExternalStore(
		subscribeToNothing,
		getShortcutModifierSnapshot,
		getServerShortcutModifierSnapshot,
	);
}

function subscribeToNothing() {
	return () => {};
}

function getShortcutModifierSnapshot() {
	return getIsMacKeyboardPlatformSnapshot() ? '⌘' : 'Ctrl';
}

function getServerShortcutModifierSnapshot() {
	return null;
}

function useOpenSearch() {
	const context = use(SearchContext);
	if (!context) throw new Error('Search triggers must be inside DocsSearchProvider');
	return context.openSearch;
}

/**
 * A field-shaped trigger that names the search and its shortcut. It suits a wide header. Narrow
 * ones use `DocsSearchTrigger`.
 */
export function DocsSearchPill({ className }: { className?: string }) {
	const openSearch = useOpenSearch();
	const modifier = useSearchShortcutModifier();
	return (
		<Button className={cx(styles.pill, className)} onPress={openSearch}>
			<Icon name="search" size="xsmall" />
			<span className={styles.pillLabel}>Search the docs</span>
			<Kbd className={styles.pillKeys} style={modifier ? undefined : { visibility: 'hidden' }}>
				{modifier ?? '⌘'}K
			</Kbd>
		</Button>
	);
}

export function DocsSearchTrigger({ className }: { className?: string }) {
	const openSearch = useOpenSearch();
	return (
		<IconButton
			aria-label="Open Search"
			className={className}
			icon="search"
			onPress={openSearch}
			prominence="low"
			size="medium"
		/>
	);
}
