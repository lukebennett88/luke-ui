import { Box } from '@luke-ui/react/box';
import { cx } from '@luke-ui/react/utils';
import type { ReactNode } from 'react';
import * as styles from './story-wrapper.css.js';

type Layout = 'flow' | 'centered' | 'full-bleed';

const layoutToBoxProps = {
	centered: {
		alignItems: 'center',
		backgroundColor: 'surface.base',
		display: 'flex',
		justifyContent: 'center',
		padding: 'space.32',
		className: styles.minimumHeight,
	},
	flow: {
		backgroundColor: 'surface.base',
		padding: 'space.32',
		className: styles.minimumHeight,
	},
	'full-bleed': {},
} as const satisfies Record<Layout, React.ComponentProps<typeof Box>>;

/** Preview widths an example can request. `narrow` suits single-column forms and short text. */
export type PreviewWidth = 'narrow';

type StoryWrapperProps = {
	children: ReactNode;
	layout?: Layout;
	previewWidth?: PreviewWidth;
	/**
	 * Docs example stage. The host paints the specimen surface, so the wrapper is transparent and
	 * pads generously. The playground leaves this off and keeps the plain base surface.
	 */
	stage?: boolean;
};

export function StoryWrapper({
	children,
	layout = 'flow',
	previewWidth,
	stage = false,
}: StoryWrapperProps) {
	const content =
		previewWidth === 'narrow' ? (
			<Box className={styles.narrowPreview} data-preview-width="narrow">
				{children}
			</Box>
		) : (
			children
		);

	if (stage && layout !== 'full-bleed') {
		return (
			<Box
				className={cx(styles.stage, layout === 'centered' && styles.stageCentered)}
				overflow="auto"
			>
				{layout === 'centered' ? content : <div className={styles.stageFlowInner}>{content}</div>}
			</Box>
		);
	}

	const boxProps = layoutToBoxProps[layout];
	return (
		<Box overflow="auto" {...boxProps}>
			{content}
		</Box>
	);
}
