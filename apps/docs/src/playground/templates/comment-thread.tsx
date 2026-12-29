import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Form } from '@luke-ui/react/form';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { vars } from '@luke-ui/react/theme';
import { useId, useState } from 'react';
import type { SubmitEvent } from 'react';

const initialComments = [
	{
		author: 'Dylan G.',
		id: 1,
		text: 'If he doesn’t see me finish, I might get passed over for refiner of the quarter and miss out on my goddamn waffle party.',
		time: '9:14 am',
	},
	{
		author: 'Irving B.',
		id: 2,
		text: 'When we’d process a file in the old days, they’d shake our hand and fill up the creamer.',
		time: '9:32 am',
	},
	{
		author: 'Dylan G.',
		id: 3,
		text: 'I still don’t buy they actually incentivized creamer.',
		time: '9:33 am',
	},
	{
		author: 'Irving B.',
		id: 4,
		text: 'They did. And back then, we were grateful for it.',
		time: '9:40 am',
	},
];

export default () => {
	const headingId = useId();
	const [comments, setComments] = useState(initialComments);
	const [draft, setDraft] = useState('');
	const [error, setError] = useState('');
	const [isResolved, setIsResolved] = useState(false);

	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		const text = draft.trim();
		if (!text) {
			setError('Write a reply first.');
			return;
		}
		// Send the reply to your server here.
		setComments([...comments, { author: 'You', id: comments.length + 1, text, time: 'Just now' }]);
		setDraft('');
	}

	function toggleResolved() {
		setIsResolved(!isResolved);
		// The draft survives, but an error about it would be out of date.
		setError('');
	}

	return (
		<Box
			aria-labelledby={headingId}
			backgroundColor="surface.raised"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			elementType="section"
			marginInline="auto"
			overflow="hidden"
			style={{ maxInlineSize: '40rem' }}
		>
			<Cluster gap="space.16" justifyContent="space-between" padding="space.24">
				<Stack gap="space.12">
					<Heading id={headingId} level={2} typography="heading4">
						Refiner of the quarter
					</Heading>
					<Text color="secondary" elementType="p" typography="caption">
						{comments.length} comments on Tumwater
					</Text>
				</Stack>
				<Button onPress={toggleResolved} size="small">
					{isResolved ? 'Reopen' : 'Resolve'}
				</Button>
			</Cluster>
			<Stack
				elementType="ol"
				gap="space.24"
				listStyle="none"
				margin="0"
				paddingBlock="0"
				paddingInline="space.24"
			>
				{comments.map((comment) => (
					<Box display="flex" elementType="li" gap="space.12" key={comment.id}>
						<Avatar name={comment.author} />
						<Stack flexGrow="1" gap="space.12" minInlineSize="0" paddingBlockStart="space.4">
							<Cluster alignItems="baseline" gap="space.8">
								<Text elementType="p" fontWeight="emphasis">
									{comment.author}
								</Text>
								<Text color="secondary" elementType="p" typography="caption">
									{comment.time}
								</Text>
							</Cluster>
							<Text elementType="p" style={{ overflowWrap: 'anywhere' }}>
								{comment.text}
							</Text>
						</Stack>
					</Box>
				))}
			</Stack>
			<Box backgroundColor="surface.subdued" marginBlockStart="space.24" padding="space.24">
				<Box role="status">
					{isResolved ? (
						<Lockup gap="space.8">
							<LockupRail>
								<Icon name="checkCircle" size="small" />
							</LockupRail>
							<LockupBody>Resolved. Reopen the thread to reply.</LockupBody>
						</Lockup>
					) : null}
				</Box>
				{isResolved ? null : (
					<Form onSubmit={handleSubmit}>
						<Cluster alignItems="end" flexWrap="nowrap" gap="space.8">
							<Box flexGrow="1" minInlineSize="0">
								<TextInputField
									autoComplete="off"
									errorMessage={error}
									label="Reply"
									onChange={(value) => {
										setDraft(value);
										setError('');
									}}
									value={draft}
								/>
							</Box>
							<Box flexShrink="0">
								<Button prominence="high" type="submit">
									Send
								</Button>
							</Box>
						</Cluster>
					</Form>
				)}
			</Box>
		</Box>
	);
};

function Avatar({ name }: { name: string }) {
	const initials = name
		.split(' ')
		.map((word) => word.charAt(0))
		.join('');

	return (
		<Box
			alignItems="center"
			aria-hidden
			backgroundColor="neutral.subtle"
			borderRadius="full"
			display="flex"
			flexShrink="0"
			justifyContent="center"
			style={{ blockSize: vars.controlSize['32'], inlineSize: vars.controlSize['32'] }}
		>
			<Text fontWeight="emphasis" typography="caption">
				{initials}
			</Text>
		</Box>
	);
}
