import { baseStyle } from './layered-style.js';

// `:root` gets `container-type: inline-size` from the Luke UI stylesheet imported in `app.css`, so an
// unnamed `@container` query measures the root width unless a nearer ancestor is a size container.
// See `docs-container-queries.ts` in `navigation/` before adding an inner container.
export const docsRoot = baseStyle({
	display: 'flex',
	flexDirection: 'column',
	minBlockSize: '100dvh',
});
