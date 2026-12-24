import { Box } from '@luke-ui/react/box';
import { vars } from '@luke-ui/react/theme';
import type { PropsWithChildren } from 'react';

export function FloatingPanel({ children }: PropsWithChildren) {
	return (
		<Box
			backgroundColor="surface.raised"
			borderRadius="surface"
			elementType="aside"
			padding="space.16"
			style={{ boxShadow: vars.shadow.floating }}
		>
			{children}
		</Box>
	);
}
