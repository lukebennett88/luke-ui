import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { cx } from '@luke-ui/react/utils';
import { ClientOnly, trimPathRight, useRouter } from '@tanstack/react-router';
import type { RouterHistory } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useReducer, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { useSpinDoctor } from 'spin-doctor';
import { useDocsTheme } from '../appearance/theme-controls.js';
import { withBasePath } from '../lib/base-path.js';
import { SiteHeader } from '../navigation/site-header.js';
import type { PlaygroundEditorHandle } from './editor';
import { EditorSkeleton, EditorSkeletonShapeScript, LoadingPill } from './editor-skeleton';
import { decodeCodeHash } from './hash.js';
import { postPlaygroundAppearance } from './playground-appearance-message.js';
import type { PlaygroundAppearance } from './playground-appearance-message.js';
import { createPlaygroundHistory } from './playground-history.js';
import type { PlaygroundHistory } from './playground-history.js';
import * as styles from './playground.css.js';
import { PreviewToolbar } from './preview-toolbar';
import { createPlaygroundPageSession } from './protocol.js';
import type { PlaygroundPagePorts, PlaygroundPageSession, PlaygroundResult } from './protocol.js';
import { RESIZE_TARGET_MINIMUM_SIZE } from './resize-target';
import rawDefaultCode from './templates/sign-in-form.tsx?raw';
import { useIsDesktop } from './use-is-desktop';
import type { ViewportWidth } from './viewport-toggle';

const PlaygroundEditor = lazy(() => import('./editor'));

export function Playground() {
	const { colorModePreference, themeIdentity } = useDocsTheme();
	const [initialCode] = useState(() => {
		if (typeof window === 'undefined') return rawDefaultCode;
		return decodeCodeHash(window.location.hash) ?? rawDefaultCode;
	});
	const { dispatch, error, showPreviewLoading } = usePreviewStatus();
	// Owned here (not by EditorSkeleton) so the pill survives the skeleton
	// remounting between loading phases instead of blinking on each one.
	const showEditorPill = useSpinDoctor(true, { delay: 800 });
	const [viewportWidth, setViewportWidth] = useState<ViewportWidth>('100%');
	const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false);
	const isDesktop = useIsDesktop();
	const iframeRef = useRef<HTMLIFrameElement>(null);
	const codeRef = useRef(initialCode);
	const editorRef = useRef<PlaygroundEditorHandle>(null);
	const appearanceRef = useRef<PlaygroundAppearance>({
		colorMode: colorModePreference,
		themeIdentity,
	});

	const sessionRef = useRef<PlaygroundPageSession | undefined>(undefined);
	const routerHistory: RouterHistory = useRouter().history;
	const historyRef = useRef<PlaygroundHistory | undefined>(undefined);

	useEffect(() => {
		const playgroundHistory = createPlaygroundHistory({
			defaultCode: rawDefaultCode,
			getCode: () => codeRef.current,
			// The router's own push gives the entry the index that it uses to tell Back from Forward.
			pushHash: (hash) => {
				const { pathname, search } = window.location;
				routerHistory.push(`${pathname}${search}#${hash}`);
			},
			replaceCode: (code) => editorRef.current?.replaceCode(code),
			replaceHash: (hash) => window.history.replaceState(window.history.state, '', `#${hash}`),
			resetCode: (code) => {
				codeRef.current = code;
				editorRef.current?.resetCode(code);
			},
			showPreview: (code) => sessionRef.current?.postCode(code),
		});
		historyRef.current = playgroundHistory;

		const playgroundPath = trimPathRight(routerHistory.location.pathname);
		// The router reports a traversal or a hash change once, where the browser can send both
		// `popstate` and `hashchange`.
		const unsubscribe = routerHistory.subscribe(({ action, location }) => {
			// The Playground stays mounted while the next page loads.
			if (trimPathRight(location.pathname) !== playgroundPath) {
				playgroundHistory.cancel();
				return;
			}
			if (action.type === 'PUSH' || action.type === 'REPLACE') return;
			playgroundHistory.restore(location.hash);
		});
		return () => {
			unsubscribe();
			playgroundHistory.cancel();
			historyRef.current = undefined;
		};
	}, [routerHistory]);

	useEffect(() => {
		const session = createPlaygroundPageSession({
			getCode: () => codeRef.current,
			getPorts: () => previewPorts(iframeRef),
			onPreviewReady: (readyPorts) => {
				// The preview applies the theme before it renders the replayed code.
				postPlaygroundAppearance(appearanceRef.current, readyPorts);
				dispatch({ type: 'ready' });
			},
			onResult: dispatch,
		});
		sessionRef.current = session;
		const onMessage = (event: MessageEvent) => session.handleMessage(event);

		window.addEventListener('message', onMessage);
		// Cover the race where the iframe announced ready before this listener attached.
		session.resync();
		return () => {
			window.removeEventListener('message', onMessage);
			sessionRef.current = undefined;
		};
	}, [dispatch]);

	useEffect(() => {
		const appearance = { colorMode: colorModePreference, themeIdentity };
		appearanceRef.current = appearance;
		postPlaygroundAppearance(appearance, previewPorts(iframeRef));
	}, [colorModePreference, themeIdentity]);

	useEffect(() => {
		if (!isPreviewFullscreen) return;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') setIsPreviewFullscreen(false);
		};

		document.addEventListener('keydown', handleKeyDown);
		return () => document.removeEventListener('keydown', handleKeyDown);
	}, [isPreviewFullscreen]);

	const handleChange = (code: string) => {
		codeRef.current = code;
		historyRef.current?.handleChange();
	};

	const handleLoadTemplate: PlaygroundHistory['loadTemplate'] = (source, isPristine) =>
		historyRef.current?.loadTemplate(source, isPristine) ?? false;

	return (
		<Stack style={{ blockSize: '100dvh' }}>
			<SiteHeader />
			<Group
				className={styles.panelGroup}
				orientation={isDesktop ? 'horizontal' : 'vertical'}
				resizeTargetMinimumSize={RESIZE_TARGET_MINIMUM_SIZE}
			>
				{/* Pane backgrounds match the GitHub high-contrast light/dark `editor.background` values in monaco-setup.ts. */}
				<Panel
					className={styles.editorPanel}
					defaultSize="50%"
					// Side by side, the editor stays wide enough for its toolbar.
					minSize={isDesktop ? '18rem' : 160}
					style={{ overflow: 'hidden' }}
				>
					<Box blockSize="100%" minBlockSize="0">
						<ClientOnly
							fallback={
								<>
									<EditorSkeleton code={initialCode} showPill={showEditorPill} />
									<EditorSkeletonShapeScript />
								</>
							}
						>
							<Suspense fallback={<EditorSkeleton code={initialCode} showPill={showEditorPill} />}>
								<PlaygroundEditor
									defaultValue={initialCode}
									getCode={() => codeRef.current}
									onChange={handleChange}
									onLoadTemplate={handleLoadTemplate}
									ref={editorRef}
									showLoadingPill={showEditorPill}
								/>
							</Suspense>
						</ClientOnly>
					</Box>
				</Panel>
				{/* react-resizable-panels owns hit-testing and the resize cursor at the document level; the grab band is configured by resizeTargetMinimumSize on Group above. */}
				<Separator aria-label="Resize editor and preview panels" className={styles.separator} />
				<Panel
					className={cx(styles.previewPanel, isPreviewFullscreen && styles.previewPanelFullscreen)}
					defaultSize="50%"
					minSize={160}
					style={{ overflow: 'hidden' }}
				>
					<Stack blockSize="100%" minBlockSize="0">
						<PreviewToolbar
							isFullscreen={isPreviewFullscreen}
							onFullscreenChange={setIsPreviewFullscreen}
							onViewportChange={setViewportWidth}
							viewportWidth={viewportWidth}
						/>
						{error === null ? null : (
							<Box
								backgroundColor="surface.base"
								borderBlockEndWidth="thin"
								borderColor="decorative"
								borderStyle="solid"
								borderWidth="none"
								paddingBlock="space.8"
								paddingInline="space.16"
								role="alert"
							>
								<Text
									className={styles.compileErrorText}
									color="danger"
									elementType="div"
									shouldDisableTrim
									typography="caption"
								>
									{error}
								</Text>
							</Box>
						)}
						<Box
							className={styles.previewCanvas}
							flexBasis="auto"
							flexGrow="1"
							flexShrink="1"
							minBlockSize="0"
						>
							<Box
								backgroundColor="surface.base"
								blockSize="100%"
								borderColor="decorative"
								borderRadius="surface"
								borderStyle="solid"
								borderWidth="thin"
								className={styles.previewFrame}
								marginInline="auto"
								maxInlineSize="100%"
								overflow="hidden"
								position="relative"
								style={{ inlineSize: viewportWidth }}
							>
								{/* Iframes swallow pointer events, which kills separator drags that cross into the preview — disable them while the separator is engaged. */}
								{/* The executable preview needs same-origin access to its parent. */}
								{/* oxlint-disable-next-line react/iframe-missing-sandbox */}
								<iframe
									className={styles.previewIframe}
									ref={iframeRef}
									src={withBasePath('/playground/preview', import.meta.env.BASE_URL)}
									title="Playground preview"
								/>
								<Cluster
									className={cx(
										styles.previewLoading,
										!showPreviewLoading && styles.previewLoadingHidden,
									)}
									justifyContent="center"
									role="status"
								>
									<LoadingPill label="Loading preview" />
								</Cluster>
							</Box>
						</Box>
					</Stack>
				</Panel>
			</Group>
		</Stack>
	);
}

/** Reads the current ports from the iframe ref, so hosts calling this always see live values. */
function previewPorts(iframeRef: RefObject<HTMLIFrameElement | null>): PlaygroundPagePorts {
	return {
		origin: window.location.origin,
		previewWindow: iframeRef.current?.contentWindow ?? null,
	};
}

type PreviewState = { status: 'connecting' } | { status: 'ready'; error: string | null };

type PreviewAction = PlaygroundResult | { type: 'ready' };

function previewReducer(state: PreviewState, action: PreviewAction): PreviewState {
	switch (action.type) {
		case 'ready': {
			if (state.status === 'ready') return state;
			return { error: null, status: 'ready' };
		}
		case 'success': {
			return { error: null, status: 'ready' };
		}
		case 'error': {
			return { error: action.message, status: 'ready' };
		}
	}
}

function usePreviewStatus() {
	const [state, dispatch] = useReducer(previewReducer, { status: 'connecting' });
	const showPreviewLoading = useSpinDoctor(state.status === 'connecting', {
		delay: 250,
		minDuration: 200,
	});

	return {
		dispatch,
		error: state.status === 'ready' ? state.error : null,
		showPreviewLoading,
	};
}
