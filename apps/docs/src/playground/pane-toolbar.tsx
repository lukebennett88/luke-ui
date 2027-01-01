import { Box } from '@luke-ui/react/box';
import type { BoxProps } from '@luke-ui/react/box';
import { vars } from '@luke-ui/react/theme';
import type { CSSProperties, ReactNode } from 'react';

type PlaygroundPaneToolbarProps = {
	children: ReactNode;
	className?: string;
	gap?: BoxProps['gap'];
	justifyContent?: BoxProps['justifyContent'];
};

/** Shared toolbar chrome for editor and preview panes so bottom borders align. */
export function PlaygroundPaneToolbar({
	children,
	className,
	gap,
	justifyContent,
}: PlaygroundPaneToolbarProps) {
	return (
		<Box
			alignItems="center"
			backgroundColor="surface.base"
			borderBlockEndWidth="thin"
			borderColor="decorative"
			borderStyle="solid"
			borderWidth="none"
			className={className}
			display="flex"
			flexShrink="0"
			gap={gap}
			justifyContent={justifyContent}
			paddingBlock="space.8"
			paddingInline={{ initial: 'space.8', bp768: 'space.12' }}
			style={toolbarStyle}
		>
			{children}
		</Box>
	);
}

/** Keeps both toolbars the same block size when their controls differ. */
const toolbarStyle = {
	minBlockSize: `calc(${vars.controlSize['32']} + ${vars.space['8']} * 2 + ${vars.borderWidth.thin})`,
} as const satisfies CSSProperties;
