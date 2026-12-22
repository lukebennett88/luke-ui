import { Box } from '@luke-ui/react/box';
import type { PropsWithChildren } from 'react';

export function PageContent({ children }: PropsWithChildren) {
	return (
		<Box maxInlineSize="container.672" padding="space.24">
			{children}
		</Box>
	);
}
