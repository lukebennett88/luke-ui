import { Box } from '@luke-ui/react/box';
import { vars } from '@luke-ui/react/theme';
import type { PropsWithChildren } from 'react';

const innerRadius = `max(0px, calc(${vars.radius.surface} - ${vars.space['8']}))`;

export function FramedPanel({ children }: PropsWithChildren) {
	return (
		<Box backgroundColor="surface.subdued" borderRadius="surface" padding="space.8">
			<Box
				backgroundColor="surface.raised"
				padding="space.16"
				style={{ borderRadius: innerRadius }}
			>
				{children}
			</Box>
		</Box>
	);
}
