import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Dialog, DialogTrigger } from '@luke-ui/react/dialog';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';

const steps = [
	{ detail: 'Mon 3 March, 9:12 am', name: 'Order placed' },
	{ detail: 'Tue 4 March, 2:40 pm', name: 'Packed by Optics and Design' },
	{ detail: 'Left Optics and Design at 9:05 am', name: 'On its way' },
	// Named for the event, so it never reads as done before the order arrives.
	{ detail: 'Expected Thu 6 March', name: 'Delivery' },
];

// Steps before this one are done. Set it to `steps.length` once the order arrives.
const currentStep: number = 2;

const details = [
	{ lines: ['Mark S.', 'Macrodata Refinement', 'Severed floor'], term: 'Delivering to' },
	{ lines: ['Mr. Milchick will leave it on your desk.'], term: 'Delivery instructions' },
	{ lines: ['2 × Finger traps', '1 × Melon bar', '1 × Caricature portrait'], term: 'Items' },
];

export default () => {
	const isDelivered = currentStep === steps.length;

	return (
		<Stack gap="space.32" marginInline="auto" style={{ maxInlineSize: '52rem' }}>
			<Cluster alignItems="start" gap="space.24" justifyContent="space-between">
				<Stack gap="space.16">
					<Heading level={2}>{isDelivered ? 'Delivered' : 'Arriving Thursday'}</Heading>
					<Text color="secondary" elementType="p">
						Order 10482, placed on 3 March
					</Text>
				</Stack>
				<DialogTrigger>
					<Button>Get help</Button>
					<Dialog
						actions={
							<Button prominence="high" slot="close">
								Done
							</Button>
						}
						description="Quote order 10482 when you ask."
						isDismissable
						title="Get help with this order"
					>
						<Text elementType="p">Visit Burt G. in Optics and Design, or ask Mr. Milchick.</Text>
					</Dialog>
				</DialogTrigger>
			</Cluster>
			<Grid columns={{ initial: 1, bp640: '3fr 2fr' }} gap="space.32">
				<Stack elementType="ol" listStyle="none" margin="0" padding="0">
					{steps.map((step, index) => {
						const isDone = index < currentStep;
						const isCurrent = index === currentStep;
						return (
							<Box
								aria-current={isCurrent ? 'step' : undefined}
								display="flex"
								elementType="li"
								gap="space.16"
								key={step.name}
							>
								<Stack alignItems="center" flexShrink="0">
									<StepMarker isCurrent={isCurrent} isDone={isDone} />
									{index < steps.length - 1 ? (
										<Box
											backgroundColor={isDone ? 'accent.solid' : 'neutral.subtle'}
											flexGrow="1"
											style={{ inlineSize: vars.borderWidth.thick, minBlockSize: '2.5rem' }}
										/>
									) : null}
								</Stack>
								<Stack gap="space.12" paddingBlockStart="space.8">
									<Text
										color={isDone || isCurrent ? 'primary' : 'secondary'}
										elementType="p"
										fontWeight={isCurrent ? 'emphasis' : 'body'}
									>
										{step.name}
										{isDone ? <VisuallyHidden>, done</VisuallyHidden> : null}
									</Text>
									<Text color="secondary" elementType="p" typography="caption">
										{step.detail}
									</Text>
								</Stack>
							</Box>
						);
					})}
				</Stack>
				<Box
					backgroundColor="surface.subdued"
					borderRadius="surface"
					display="flex"
					elementType="dl"
					flexDirection="column"
					gap="space.24"
					margin="0"
					padding="space.24"
				>
					{details.map(({ lines, term }) => (
						<Stack gap="space.12" key={term}>
							<Text color="secondary" elementType="dt" typography="caption">
								{term}
							</Text>
							<Stack elementType="dd" gap="space.12" margin="0">
								{lines.map((line) => (
									<Text elementType="div" key={line}>
										{line}
									</Text>
								))}
							</Stack>
						</Stack>
					))}
				</Box>
			</Grid>
		</Stack>
	);
};

type StepMarkerProps = { isCurrent: boolean; isDone: boolean };

function StepMarker({ isCurrent, isDone }: StepMarkerProps) {
	return (
		<Box
			alignItems="center"
			backgroundColor={isDone ? 'accent.solid' : 'surface.base'}
			borderColor={isDone || isCurrent ? 'accent.strong' : 'control'}
			borderRadius="full"
			borderStyle="solid"
			borderWidth={isCurrent ? 'thick' : 'thin'}
			display="flex"
			flexShrink="0"
			justifyContent="center"
			style={{ blockSize: '1.75rem', inlineSize: '1.75rem' }}
		>
			{isDone ? <Icon name="check" size="xsmall" /> : null}
			{isCurrent ? (
				<Box
					backgroundColor="accent.solid"
					borderRadius="full"
					style={{ blockSize: vars.space['8'], inlineSize: vars.space['8'] }}
				/>
			) : null}
		</Box>
	);
}
