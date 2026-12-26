import { Button } from '@luke-ui/react/button';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import type { IconName } from '@luke-ui/react/icon';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import type { ReactNode } from 'react';

interface EmptyStateProps {
	action?: ReactNode;
	description: string;
	icon: IconName;
	title: string;
}

function EmptyState({ action, description, icon, title }: EmptyStateProps) {
	return (
		<Stack alignItems="center" gap="space.16">
			<Icon name={icon} size="large" />
			<Stack alignItems="center" gap="space.12">
				<Heading textAlign="center" typography="heading4">
					{title}
				</Heading>
				<Text color="secondary" elementType="p" textAlign="center">
					{description}
				</Text>
			</Stack>
			{action}
		</Stack>
	);
}

export default () => {
	return (
		<EmptyState
			action={<Button>Clear search</Button>}
			description="Check the spelling or try a shorter search."
			icon="search"
			title="No results"
		/>
	);
};
