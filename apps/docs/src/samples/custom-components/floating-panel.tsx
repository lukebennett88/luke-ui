import { Box } from '@luke-ui/react/box';
import { vars } from '@luke-ui/react/theme';
import type { ReactNode } from 'react';

interface FloatingPanelProps {
	'aria-label': string;
	children: ReactNode;
}

export function FloatingPanel(props: FloatingPanelProps) {
	return (
		<Box
			{...props}
			backgroundColor="surface.raised"
			borderRadius="surface"
			elementType="aside"
			padding="space.16"
			style={{ boxShadow: vars.shadow.floating }}
		/>
	);
}
