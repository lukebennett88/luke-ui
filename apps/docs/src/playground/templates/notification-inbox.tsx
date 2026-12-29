import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Stack } from '@luke-ui/react/stack';
import { SwitchField } from '@luke-ui/react/switch-field';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useRef, useState } from 'react';

const notifications = [
	{
		id: 'dance',
		message: 'You may choose one genre and one accessory.',
		time: '10 minutes ago',
		title: 'Music Dance Experience approved',
	},
	{
		id: 'wellness',
		message: 'Just relax your body and be open to the facts. Try to enjoy each equally.',
		time: '2 hours ago',
		title: 'Wellness session with Ms. Casey',
	},
	{
		id: 'request',
		message: 'I am a person. You are not. I make the decisions. You do not.',
		time: 'Yesterday',
		title: 'Your resignation request was denied',
	},
	{
		id: 'perk',
		message: 'Finger trap is fun, as long as you know how to use it safely.',
		time: 'Monday',
		title: 'Dylan G. sent you a finger trap',
	},
];

export default () => {
	const headingRef = useRef<HTMLElement>(null);
	const [storedUnreadIds, setStoredUnreadIds] = useState(['dance', 'wellness', 'request']);
	// Hides the stored ids instead of clearing them, so Undo only has to turn this off.
	const [isAllRead, setIsAllRead] = useState(false);
	const [openId, setOpenId] = useState<string | null>(null);
	const [isUnreadOnly, setIsUnreadOnly] = useState(false);
	const unreadIds = isAllRead ? [] : storedUnreadIds;
	// The open notification stays in a filtered list, so reading it does not make it vanish.
	const visible = notifications.filter(
		({ id }) => !isUnreadOnly || unreadIds.includes(id) || id === openId,
	);

	function toggleOpen(id: string) {
		const isClosing = id === openId;
		setOpenId(isClosing ? null : id);
		setStoredUnreadIds(unreadIds.filter((unreadId) => unreadId !== id));
		setIsAllRead(false);
		// With the filter on, a read notification leaves the list when it closes, and its button with it.
		if (isClosing && isUnreadOnly) headingRef.current?.focus();
	}

	return (
		<Stack gap="space.24" marginInline="auto" style={{ maxInlineSize: '44rem' }}>
			<Cluster gap="space.16" justifyContent="space-between">
				<Stack gap="space.16">
					<Heading level={2} ref={headingRef} tabIndex={-1}>
						Notifications
					</Heading>
					<Text color="secondary" elementType="p" role="status">
						{isAllRead ? 'All marked as read' : `${unreadIds.length} unread`}
					</Text>
				</Stack>
				<Button
					isDisabled={unreadIds.length === 0 && !isAllRead}
					onPress={() => setIsAllRead(!isAllRead)}
				>
					{isAllRead ? 'Undo' : 'Mark all as read'}
				</Button>
			</Cluster>
			<SwitchField isSelected={isUnreadOnly} label="Unread only" onChange={setIsUnreadOnly} />
			{visible.length === 0 ? (
				<Box
					alignItems="center"
					backgroundColor="surface.subdued"
					borderRadius="surface"
					display="flex"
					flexDirection="column"
					gap="space.16"
					paddingBlock="space.48"
					paddingInline="space.24"
				>
					<Icon name="checkCircle" />
					<Text elementType="p" fontWeight="emphasis">
						Nothing unread
					</Text>
					<Text color="secondary" elementType="p" textAlign="center">
						The work is mysterious and important.
					</Text>
				</Box>
			) : (
				<Stack elementType="ul" listStyle="none" margin="0" padding="0">
					{visible.map((notification) => {
						const isUnread = unreadIds.includes(notification.id);
						const isOpen = notification.id === openId;
						return (
							<Box
								borderBlockStartWidth="thin"
								borderColor="decorative"
								borderStyle="solid"
								borderWidth="none"
								display="flex"
								elementType="li"
								gap="space.12"
								key={notification.id}
								paddingBlock="space.16"
							>
								{/* Read notifications keep the dot's space, so the text stays in one column. */}
								<Box
									backgroundColor={isUnread ? 'accent.solid' : undefined}
									borderRadius="full"
									flexShrink="0"
									marginBlockStart="space.8"
									style={{ blockSize: vars.space['8'], inlineSize: vars.space['8'] }}
								/>
								<Stack flexGrow="1" gap="space.8" minInlineSize="0">
									<Cluster gap="space.8" justifyContent="space-between">
										{/* Opening a notification is what marks it as read. */}
										<Text fontWeight={isUnread ? 'emphasis' : 'body'}>
											<Button
												appearance="text"
												aria-expanded={isOpen}
												onPress={() => toggleOpen(notification.id)}
											>
												{notification.title}
												{isUnread ? <VisuallyHidden>, unread</VisuallyHidden> : null}
											</Button>
										</Text>
										<Text color="secondary" typography="caption">
											{notification.time}
										</Text>
									</Cluster>
									{isOpen ? <Text elementType="p">{notification.message}</Text> : null}
								</Stack>
							</Box>
						);
					})}
				</Stack>
			)}
		</Stack>
	);
};
