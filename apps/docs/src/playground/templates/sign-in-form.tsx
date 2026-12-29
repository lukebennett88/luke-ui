import { zodResolver } from '@hookform/resolvers/zod';
import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import * as z from 'zod';

const DIGIT_PATTERN = /\d/;

const schema = z.object({
	email: z.email('Enter a valid email address.'),
	password: z
		.string()
		.min(1, 'Enter a password.')
		.refine((value) => value.length >= 8 && DIGIT_PATTERN.test(value), {
			message: 'Use at least 8 characters, including a number.',
		}),
});

const modes = {
	signIn: {
		confirmation: 'Signed in as',
		otherMode: 'signUp',
		passwordAutoComplete: 'current-password',
		submit: 'Sign in',
		switchTo: 'Create an account',
		title: 'Sign in',
	},
	signUp: {
		confirmation: 'Account created for',
		otherMode: 'signIn',
		passwordAutoComplete: 'new-password',
		submit: 'Create account',
		switchTo: 'Sign in instead',
		title: 'Create an account',
	},
} as const;

export default () => {
	const [modeName, setModeName] = useState<keyof typeof modes>('signIn');
	const mode = modes[modeName];
	const form = useForm({
		defaultValues: { email: '', password: '' },
		resolver: zodResolver(schema),
	});

	// Set on a valid submit, and cleared when a field changes.
	const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);

	const handleSubmit = form.handleSubmit((values) => {
		// Sign in, or create the account, on your server here.
		setConfirmedEmail(values.email);
	});

	// Keeps what someone has typed, and drops messages about the other mode.
	function switchMode() {
		setModeName(mode.otherMode);
		setConfirmedEmail(null);
		form.clearErrors();
	}

	return (
		<Box
			// These utility props turn a plain Box into a card. Background, border,
			// radius, and shadow all come from the theme scale.
			backgroundColor="surface.subdued"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			boxShadow="raised"
			marginInline="auto"
			// Utility props take an object keyed by breakpoint. Breakpoints are
			// container queries resolved against the theme root, so this follows the
			// preview's inline size.
			paddingBlock={{
				initial: 'space.32',
				bp768: 'space.64',
			}}
			paddingInline={{
				initial: 'space.24',
				bp768: 'space.48',
			}}
			renderRoot={(domProps) => <form {...domProps} onSubmit={handleSubmit} />}
			style={{ maxInlineSize: '26rem' }}
		>
			<Stack gap="space.24">
				<Stack gap="space.16">
					<Heading level={2}>{mode.title}</Heading>
					<Text color="secondary" elementType="p">
						“Now to start, who are you?”
					</Text>
				</Stack>
				<Stack gap="space.16">
					<Controller
						control={form.control}
						name="email"
						render={({ field, fieldState }) => (
							<TextInputField
								autoComplete="email"
								errorMessage={fieldState.error?.message}
								inputRef={field.ref}
								isRequired
								label="Email address"
								name="email"
								onBlur={field.onBlur}
								onChange={(value) => {
									field.onChange(value);
									setConfirmedEmail(null);
								}}
								placeholder="mark.s@lumon.example"
								type="email"
								validationBehavior="aria"
								value={field.value}
							/>
						)}
					/>
					<Controller
						control={form.control}
						name="password"
						render={({ field, fieldState }) => (
							<TextInputField
								autoComplete={mode.passwordAutoComplete}
								description="At least 8 characters, including a number."
								errorMessage={fieldState.error?.message}
								inputRef={field.ref}
								isRequired
								label="Password"
								minLength={8}
								name="password"
								onBlur={field.onBlur}
								onChange={(value) => {
									field.onChange(value);
									setConfirmedEmail(null);
								}}
								type="password"
								validationBehavior="aria"
								value={field.value}
							/>
						)}
					/>
				</Stack>
				<Cluster gap="space.12" justifyContent="flex-end">
					<Button onPress={switchMode} type="button">
						{mode.switchTo}
					</Button>
					<Button prominence="high" type="submit">
						{mode.submit}
					</Button>
				</Cluster>
			</Stack>
			{/* Stays mounted while empty, so a screen reader announces the confirmation. */}
			<Box role="status">
				{confirmedEmail ? (
					<Box
						backgroundColor="success.subtle"
						borderRadius="control"
						marginBlockStart="space.24"
						padding="space.12"
					>
						<Text elementType="p">
							{mode.confirmation} {confirmedEmail}
						</Text>
					</Box>
				) : null}
			</Box>
		</Box>
	);
};
