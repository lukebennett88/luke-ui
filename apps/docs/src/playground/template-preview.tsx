import { Box } from '@luke-ui/react/box';
import { StrictMode, Suspense, useEffect, useId, useRef } from 'react';
import type { ComponentType, CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from 'react-error-boundary';

type TemplatePreviewProps = {
	Preview: ComponentType;
};

/**
 * A miniature of the running template, drawn in the site's theme. It is decorative, so it is inert
 * and hidden from assistive technology.
 *
 * It renders in its own React root because the gallery's dialog, search field, and list box pass
 * context that would otherwise reach the template's fields, buttons, and text. The root waits until
 * the miniature is about to scroll into view, so a long gallery opens as quickly as a short one.
 */
export function TemplatePreview({ Preview }: TemplatePreviewProps) {
	const stageRef = useRef<HTMLDivElement>(null);
	const identifierPrefix = useId();

	useEffect(() => {
		const stage = stageRef.current;
		if (!stage) return;
		const container = document.createElement('div');
		stage.append(container);
		// Separate roots repeat the same generated ids unless each has its own prefix.
		const root = createRoot(container, { identifierPrefix });

		const showWhenNear: IntersectionObserverCallback = (entries, observer) => {
			if (!entries.some((entry) => entry.isIntersecting)) return;
			observer.disconnect();
			root.render(
				<StrictMode>
					{/* A miniature that fails to load leaves its card usable. */}
					<ErrorBoundary fallback={null}>
						<Suspense fallback={null}>
							<Preview />
						</Suspense>
					</ErrorBoundary>
				</StrictMode>,
			);
		};
		// The margin draws the next row before it scrolls into view.
		const observer = new IntersectionObserver(showWhenNear, { scrollMargin: '320px' });
		observer.observe(stage);

		return () => {
			observer.disconnect();
			container.remove();
			// React cannot unmount one root while it renders another.
			setTimeout(() => root.unmount());
		};
	}, [Preview, identifierPrefix]);

	return (
		<Box
			aria-hidden
			backgroundColor="surface.base"
			borderBlockEndWidth="thin"
			borderColor="decorative"
			borderStyle="solid"
			borderWidth="none"
			flexShrink="0"
			inert
			overflow="hidden"
			style={{ blockSize: '12rem' }}
		>
			<Box padding="space.32" ref={stageRef} style={miniatureStyle} />
		</Box>
	);
}

const MINIATURE_SCALE = 0.4;

/**
 * Lays the template out at its real size, then scales the result to the stage's width. As a size
 * container, it answers the template's breakpoints with that real width, not the page's.
 */
const miniatureStyle = {
	containerType: 'inline-size',
	inlineSize: `${100 / MINIATURE_SCALE}%`,
	scale: String(MINIATURE_SCALE),
	transformOrigin: '0 0',
} as const satisfies CSSProperties;
