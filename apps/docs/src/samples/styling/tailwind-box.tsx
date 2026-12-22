import { Box } from '@luke-ui/react/box';
import type { PropsWithChildren } from 'react';

export function PageContent({ children }: PropsWithChildren) {
	return (
		<Box className="mx-auto max-w-5xl" paddingInline="space.16">
			{children}
		</Box>
	);
}
