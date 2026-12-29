import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Stack } from '@luke-ui/react/stack';
import { SwitchField } from '@luke-ui/react/switch-field';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { useId, useState } from 'react';

const alerts = [
	{ description: 'When someone mentions you by name.', id: 'mentions', label: 'Mentions' },
	{
		description: 'When Ms. Casey has a session for you.',
		id: 'wellness',
		label: 'Wellness sessions',
	},
	{ description: 'When you reach a new perk tier.', id: 'perks', label: 'Perks' },
];

// Each state picks a semantic role. The theme decides what the role looks like.
const states = {
	active: {
		action: 'Pause all',
		icon: 'checkCircle',
		message: 'You get the alerts you turn on below.',
		role: 'success',
		title: 'Notifications are on',
	},
	paused: {
		action: 'Resume',
		icon: 'exclamationTriangle',
		message: 'Your choices are kept for when you resume.',
		role: 'warning',
		title: 'Notifications are paused',
	},
} as const;

export default () => {
	const headingId = useId();
	const [isPaused, setIsPaused] = useState(false);
	const [enabled, setEnabled] = useState(['mentions', 'wellness']);
	const state = isPaused ? states.paused : states.active;

	// Changes apply straight away, so the panel has switches and no save button.
	function setAlert(id: string, isEnabled: boolean) {
		setEnabled((current) =>
			isEnabled ? [...current, id] : current.filter((enabledId) => enabledId !== id),
		);
	}

	return (
		<Box
			aria-labelledby={headingId}
			backgroundColor="surface.raised"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			boxShadow="raised"
			elementType="section"
			marginInline="auto"
			overflow="hidden"
			style={{ maxInlineSize: '32rem' }}
		>
			{/* A solid background gives the text inside it a readable colour. */}
			<Box backgroundColor="accent.solid" padding="space.24">
				<Heading id={headingId} level={2}>
					Notifications
				</Heading>
			</Box>
			<Stack gap="space.24" padding="space.24">
				<Box
					backgroundColor={`${state.role}.subtle`}
					borderColor={`${state.role}.strong`}
					borderRadius="control"
					borderStyle="solid"
					borderWidth="thin"
					padding="space.16"
				>
					<Cluster gap="space.16" justifyContent="space-between">
						<Cluster flexWrap="nowrap" gap="space.12">
							<Box
								alignItems="center"
								backgroundColor={`${state.role}.solid`}
								borderRadius="full"
								display="flex"
								flexShrink="0"
								justifyContent="center"
								// Read a token from `vars` where a component has no prop for it.
								style={{ blockSize: vars.controlSize['32'], inlineSize: vars.controlSize['32'] }}
							>
								<Icon name={state.icon} size="small" />
							</Box>
							<Stack gap="space.12" role="status">
								<Text fontWeight="emphasis">{state.title}</Text>
								<Text>{state.message}</Text>
							</Stack>
						</Cluster>
						<Button onPress={() => setIsPaused(!isPaused)} size="small">
							{state.action}
						</Button>
					</Cluster>
				</Box>
				<Stack gap="space.24">
					{alerts.map((alert) => (
						<SwitchField
							description={alert.description}
							isDisabled={isPaused}
							isSelected={enabled.includes(alert.id)}
							key={alert.id}
							label={alert.label}
							onChange={(isEnabled) => setAlert(alert.id, isEnabled)}
						/>
					))}
				</Stack>
			</Stack>
			<Box backgroundColor="surface.subdued" paddingBlock="space.16" paddingInline="space.24">
				<Text color="secondary" elementType="p" typography="caption">
					Messages from the Board always reach you, even while notifications are paused.
				</Text>
			</Box>
		</Box>
	);
};
