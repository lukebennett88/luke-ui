import { Box } from '@luke-ui/react/box';
import type { ReactNode } from 'react';
import { SiteHeader } from './site-header.js';

/**
 * The frame for pages without the docs sidebar: the header, then the page in one `main` running to
 * the bottom. Both sit on the base surface, with a hairline under the header.
 */
export function SiteFrame({
	children,
	hideActiveDestination,
}: {
	children: ReactNode;
	hideActiveDestination?: boolean;
}) {
	return (
		<Box backgroundColor="surface.base" display="flex" flexDirection="column" flexGrow="1">
			<SiteHeader hideActiveDestination={hideActiveDestination} />
			<Box elementType="main" flexGrow="1">
				{children}
			</Box>
		</Box>
	);
}
