import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useId, useState } from 'react';

const steps = [
	{
		description: '“Now to start, who are you?”',
		id: 'survey',
		label: 'Answer the welcome survey',
	},
	{
		description: '“I’m making this video roughly two hours before it will be shown to me.”',
		id: 'video',
		label: 'Watch your outie’s video',
	},
	{
		description: '“Let not weakness live in your veins, cherished workers.”',
		id: 'handbook',
		label: 'Read the employee handbook',
	},
	{
		description: '“It doesn’t make sense till you see it, and it takes a while to see.”',
		id: 'refine',
		label: 'Refine your first file',
	},
];

export default () => {
	const headingId = useId();
	const listId = useId();
	const [doneIds, setDoneIds] = useState(['survey']);
	const [isExpanded, setIsExpanded] = useState(true);
	const isComplete = doneIds.length === steps.length;
	const nextStep = steps.find((step) => !doneIds.includes(step.id));

	function toggleDone(id: string) {
		setDoneIds(doneIds.includes(id) ? doneIds.filter((doneId) => doneId !== id) : [...doneIds, id]);
	}

	return (
		<Box
			aria-labelledby={headingId}
			backgroundColor="surface.raised"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			display="flex"
			elementType="section"
			flexDirection="column"
			gap="space.24"
			marginInline="auto"
			padding="space.24"
			style={{ maxInlineSize: '40rem' }}
		>
			<Cluster alignItems="start" flexWrap="nowrap" gap="space.16" justifyContent="space-between">
				<Stack gap="space.16">
					<Heading id={headingId} level={2} typography="heading3">
						{isComplete ? 'Orientation complete' : 'Welcome to the severed floor'}
					</Heading>
					<Text color="secondary" elementType="p" role="status">
						{isComplete
							? `All ${steps.length} steps done`
							: `${doneIds.length} of ${steps.length} steps done`}
					</Text>
				</Stack>
				<Box flexShrink="0">
					<Button
						aria-controls={isExpanded ? listId : undefined}
						aria-expanded={isExpanded}
						onPress={() => setIsExpanded(!isExpanded)}
						prominence="low"
						size="small"
					>
						{isExpanded ? 'Hide steps' : 'Show steps'}
					</Button>
				</Box>
			</Cluster>
			<Box
				aria-labelledby={headingId}
				aria-valuemax={steps.length}
				aria-valuemin={0}
				aria-valuenow={doneIds.length}
				backgroundColor="neutral.subtle"
				borderRadius="full"
				overflow="hidden"
				role="progressbar"
				style={{ blockSize: vars.space['8'] }}
			>
				<Box
					backgroundColor={isComplete ? 'success.solid' : 'accent.solid'}
					blockSize="100%"
					style={{ inlineSize: `${(doneIds.length / steps.length) * 100}%` }}
				/>
			</Box>
			{isExpanded ? (
				<Stack elementType="ol" id={listId} listStyle="none" margin="0" padding="0">
					{steps.map((step) => {
						const isDone = doneIds.includes(step.id);
						return (
							<Box
								borderBlockStartWidth="thin"
								borderColor="decorative"
								borderStyle="solid"
								borderWidth="none"
								elementType="li"
								key={step.id}
								paddingBlock="space.16"
							>
								{/* A shared column keeps the buttons in line, whatever the length of the text. */}
								<Grid
									alignItems="center"
									columns={{ initial: 1, bp640: '1fr auto' }}
									gap="space.16"
									justifyItems="start"
								>
									<Lockup gap="space.12">
										<LockupRail>
											<StepMarker isDone={isDone} />
										</LockupRail>
										<LockupBody>
											<Stack gap="space.12">
												<Text elementType="p" fontWeight="emphasis">
													{step.label}
													{isDone ? <VisuallyHidden>, done</VisuallyHidden> : null}
												</Text>
												<Text color="secondary" elementType="p">
													{step.description}
												</Text>
											</Stack>
										</LockupBody>
									</Lockup>
									{/* One button per step. It keeps its place and its focus when the step changes. */}
									<Button
										aria-label={`${isDone ? 'Undo' : 'Mark as done'}: ${step.label}`}
										onPress={() => toggleDone(step.id)}
										prominence={getProminence(isDone, step === nextStep)}
										size="small"
									>
										{isDone ? 'Undo' : 'Mark as done'}
									</Button>
								</Grid>
							</Box>
						);
					})}
				</Stack>
			) : null}
		</Box>
	);
};

/** Only the next step stands out, so there is one obvious thing to do. */
function getProminence(isDone: boolean, isNext: boolean) {
	if (isDone) return 'low';
	return isNext ? 'high' : 'standard';
}

/** Shows progress only. The step's button is what changes it. */
function StepMarker({ isDone }: { isDone: boolean }) {
	return (
		<Box
			alignItems="center"
			backgroundColor={isDone ? 'success.solid' : undefined}
			borderColor={isDone ? 'success.strong' : 'control'}
			borderRadius="full"
			borderStyle="solid"
			borderWidth="thin"
			display="flex"
			justifyContent="center"
			style={{ blockSize: '1.5rem', inlineSize: '1.5rem' }}
		>
			{isDone ? <Icon name="check" size="xsmall" /> : null}
		</Box>
	);
}
