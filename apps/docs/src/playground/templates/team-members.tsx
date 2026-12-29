import { AlertDialog } from '@luke-ui/react/alert-dialog';
import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Dialog, DialogTrigger } from '@luke-ui/react/dialog';
import { Form } from '@luke-ui/react/form';
import { Heading } from '@luke-ui/react/heading';
import { IconButton } from '@luke-ui/react/icon-button';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { vars } from '@luke-ui/react/theme';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode, SubmitEvent } from 'react';

type Member = { email: string; name: string; role: string };
type Invitation = { email: string; role: string };

/** A removal that someone asked for. It outlives its dialog, so the title stays put as that fades out. */
type Removal = { member: Member; status: 'cancelled' | 'confirmed' | 'confirming' };

const roles = [
	{ id: 'supervisor', label: 'Supervisor' },
	{ id: 'chief', label: 'Department chief' },
	{ id: 'refiner', label: 'Refiner' },
];

// The first member is signed in, and cannot change or remove themselves.
const initialMembers: Array<Member> = [
	{ email: 'milchick@lumon.example', name: 'Seth Milchick', role: 'supervisor' },
	{ email: 'mark.s@lumon.example', name: 'Mark S.', role: 'chief' },
	{ email: 'helly.r@lumon.example', name: 'Helly R.', role: 'refiner' },
	{ email: 'irving.b@lumon.example', name: 'Irving B.', role: 'refiner' },
	{ email: 'dylan.g@lumon.example', name: 'Dylan G.', role: 'refiner' },
];

const initialInvitations: Array<Invitation> = [{ email: 'burt.g@lumon.example', role: 'refiner' }];

export default () => {
	const headingRef = useRef<HTMLElement>(null);
	const [members, setMembers] = useState(initialMembers);
	const [invitations, setInvitations] = useState(initialInvitations);
	const [status, setStatus] = useState('');
	const [removal, setRemoval] = useState<Removal | null>(null);

	// The button that opened the dialog leaves with its row, so give focus somewhere to go.
	useEffect(() => {
		if (removal?.status === 'confirmed') headingRef.current?.focus();
	}, [removal]);

	function setRole(member: Member, role: string) {
		setMembers(members.map((other) => (other === member ? { ...other, role } : other)));
		setStatus(`${member.name} is now a ${getRoleLabel(role).toLowerCase()}`);
	}

	function removeMember(member: Member) {
		setMembers(members.filter(({ email }) => email !== member.email));
		setRemoval({ member, status: 'confirmed' });
		setStatus(`${member.name} removed`);
	}

	function cancelInvitation({ email }: Invitation) {
		setInvitations(invitations.filter((invitation) => invitation.email !== email));
		setStatus(`Invitation to ${email} cancelled`);
		headingRef.current?.focus();
	}

	return (
		<Stack gap="space.32" marginInline="auto" style={{ maxInlineSize: '48rem' }}>
			<Cluster gap="space.16" justifyContent="space-between">
				<Stack gap="space.16">
					<Heading level={2} ref={headingRef} tabIndex={-1}>
						Macrodata Refinement
					</Heading>
					{/* Reports each change beside the heading, where it stays in view. */}
					<Text color="secondary" elementType="p" role="status">
						{status || `${members.length} team members`}
					</Text>
				</Stack>
				<InviteDialog
					invitedEmails={invitations.map(({ email }) => email)}
					memberEmails={members.map(({ email }) => email)}
					onInvite={(invitation) => {
						setInvitations([...invitations, invitation]);
						setStatus(`Invitation sent to ${invitation.email}`);
					}}
				/>
			</Cluster>
			<Stack elementType="ul" listStyle="none" margin="0" padding="0">
				{members.map((member, index) => (
					<Row detail={member.email} key={member.email} title={member.name}>
						{index === 0 ? (
							<Text color="secondary">{getRoleLabel(member.role)} (you)</Text>
						) : (
							<Cluster flexWrap="nowrap" gap="space.8">
								<Box style={{ inlineSize: '11rem' }}>
									<SelectField
										aria-label={`Role for ${member.name}`}
										items={roles}
										onChange={(role) => setRole(member, String(role))}
										size="small"
										value={member.role}
									>
										{(role) => <SelectItem>{role.label}</SelectItem>}
									</SelectField>
								</Box>
								<IconButton
									aria-label={`Remove ${member.name}`}
									icon="delete"
									onPress={() => setRemoval({ member, status: 'confirming' })}
									prominence="low"
									size="small"
								/>
							</Cluster>
						)}
					</Row>
				))}
			</Stack>
			{invitations.length > 0 ? (
				<Stack gap="space.16">
					<Heading level={3} typography="heading4">
						Waiting for a reply
					</Heading>
					<Stack elementType="ul" listStyle="none" margin="0" padding="0">
						{invitations.map((invitation) => (
							<Row
								detail={`Invited as a ${getRoleLabel(invitation.role).toLowerCase()}`}
								key={invitation.email}
								title={invitation.email}
							>
								<Button
									aria-label={`Cancel invitation to ${invitation.email}`}
									onPress={() => cancelInvitation(invitation)}
									size="small"
								>
									Cancel invitation
								</Button>
							</Row>
						))}
					</Stack>
				</Stack>
			) : null}
			{removal ? (
				<AlertDialog
					confirmAction={() => removeMember(removal.member)}
					confirmLabel="Remove"
					description="They lose access to the severed floor today."
					isOpen={removal.status === 'confirming'}
					// The dialog reports only a cancel. Confirming closes it through `status`.
					onOpenChange={() => setRemoval({ ...removal, status: 'cancelled' })}
					title={`Remove ${removal.member.name}?`}
				/>
			) : null}
		</Stack>
	);
};

function getRoleLabel(id: string) {
	return roles.find((role) => role.id === id)?.label ?? id;
}

type RowProps = { children: ReactNode; detail: string; title: string };

function Row({ children, detail, title }: RowProps) {
	return (
		<Box
			borderBlockStartWidth="thin"
			borderColor="decorative"
			borderStyle="solid"
			borderWidth="none"
			elementType="li"
			paddingBlock="space.16"
		>
			<Cluster gap="space.16" justifyContent="space-between">
				<Lockup gap="space.12" railAlignment="center">
					<LockupRail>
						<Avatar label={title} />
					</LockupRail>
					<LockupBody>
						<Stack gap="space.12">
							<Text elementType="p" fontWeight="emphasis" style={{ overflowWrap: 'anywhere' }}>
								{title}
							</Text>
							<Text color="secondary" elementType="p" typography="caption">
								{detail}
							</Text>
						</Stack>
					</LockupBody>
				</Lockup>
				{children}
			</Cluster>
		</Box>
	);
}

type InviteDialogProps = {
	invitedEmails: Array<string>;
	memberEmails: Array<string>;
	onInvite: (invitation: Invitation) => void;
};

function InviteDialog({ invitedEmails, memberEmails, onInvite }: InviteDialogProps) {
	const formId = useId();
	const [email, setEmail] = useState('');
	const [role, setRole] = useState('refiner');
	const [isOpen, setIsOpen] = useState(false);

	// Runs only when every field is valid. The fields show their own errors.
	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		// Send the invitation from your server here.
		onInvite({ email: normalizeEmail(email), role });
		setEmail('');
		setRole('refiner');
		setIsOpen(false);
	}

	return (
		<DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
			<Button prominence="high">Invite someone</Button>
			<Dialog
				actions={
					<>
						<Button prominence="low" slot="close">
							Cancel
						</Button>
						<Button form={formId} prominence="high" type="submit">
							Send invitation
						</Button>
					</>
				}
				title="Invite someone"
			>
				<Form id={formId} onSubmit={handleSubmit}>
					<Stack gap="space.24">
						<TextInputField
							autoComplete="off"
							isRequired
							label="Email address"
							name="email"
							onChange={setEmail}
							type="email"
							validate={(value) => {
								const address = normalizeEmail(value);
								if (memberEmails.includes(address)) return 'They are already on the team.';
								if (invitedEmails.includes(address)) return 'They already have an invitation.';
								return null;
							}}
							value={email}
						/>
						<SelectField
							items={roles}
							label="Role"
							name="role"
							onChange={(value) => setRole(String(value))}
							value={role}
						>
							{(item) => <SelectItem>{item.label}</SelectItem>}
						</SelectField>
					</Stack>
				</Form>
			</Dialog>
		</DialogTrigger>
	);
}

/** Two spellings of one address differ only in case, so compare them in lower case. */
function normalizeEmail(email: string) {
	return email.trim().toLowerCase();
}

function Avatar({ label }: { label: string }) {
	const initials = label
		.split(' ')
		.slice(0, 2)
		.map((word) => word.charAt(0).toUpperCase())
		.join('');

	return (
		<Box
			alignItems="center"
			aria-hidden
			backgroundColor="neutral.subtle"
			borderRadius="full"
			display="flex"
			justifyContent="center"
			style={{ blockSize: vars.controlSize['40'], inlineSize: vars.controlSize['40'] }}
		>
			<Text fontWeight="emphasis" typography="caption">
				{initials}
			</Text>
		</Box>
	);
}
