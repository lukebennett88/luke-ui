import { Box } from '@luke-ui/react/box';
import { Heading } from '@luke-ui/react/heading';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import type { TextProps } from '@luke-ui/react/text';
import type { ReactNode } from 'react';
import * as styles from './settings.css.js';

export function SettingsPage({ children, title }: { children: ReactNode; title: string }) {
	return (
		<Stack gap="space.24">
			<Heading level={1} shouldDisableTrim tabIndex={-1} typography="heading2">
				{title}
			</Heading>
			{children}
		</Stack>
	);
}

export function SettingsSection({ children, title }: { children: ReactNode; title?: string }) {
	return (
		<Stack elementType="section" gap="space.24" marginBlockEnd="space.32">
			{title ? (
				<Heading level={2} shouldDisableTrim typography="lead">
					{title}
				</Heading>
			) : null}
			<Box
				backgroundColor="surface.base"
				borderColor="decorative"
				borderRadius="surface"
				borderStyle="solid"
				borderWidth="thin"
				overflow="hidden"
			>
				{children}
			</Box>
		</Stack>
	);
}

export function SettingsRowShell({ children }: { children: ReactNode }) {
	return <Box className={styles.settingsRow}>{children}</Box>;
}

export function SettingsRowControl({ children }: { children: ReactNode }) {
	return (
		<Box
			className={styles.rowControl}
			display="flex"
			flexShrink="0"
			justifyContent="flex-end"
			marginInlineStart="auto"
		>
			{children}
		</Box>
	);
}

export function SettingsRow({
	children,
	descriptionId,
	hint,
	label,
	labelId,
}: {
	children: ReactNode;
	descriptionId?: string;
	hint?: string;
	label: string;
	labelId?: string;
}) {
	return (
		<SettingsRowShell>
			<Stack flexGrow="1" gap="space.4" minInlineSize="0">
				<Text id={labelId} typography="label">
					{label}
				</Text>
				{hint ? (
					<Text color="secondary" fontWeight="body" id={descriptionId} typography="label">
						{hint}
					</Text>
				) : null}
			</Stack>
			<SettingsRowControl>{children}</SettingsRowControl>
		</SettingsRowShell>
	);
}

export function SettingsStatus({
	children,
	role = 'status',
	tone,
}: {
	children: ReactNode;
	role?: 'status' | 'alert';
	tone?: 'danger' | 'success';
}) {
	if (children == null || children === false || children === '') return null;
	const textColor: TextProps['color'] = (() => {
		if (tone === 'danger') return 'danger';
		if (tone === 'success') return 'success';
		return 'secondary';
	})();

	return (
		<Box marginBlockStart="space.12">
			<Text color={textColor} elementType="p" role={role} typography="caption">
				{children}
			</Text>
		</Box>
	);
}
