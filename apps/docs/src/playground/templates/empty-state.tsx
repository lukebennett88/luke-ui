import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Dialog } from '@luke-ui/react/dialog';
import { Form } from '@luke-ui/react/form';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Numeral } from '@luke-ui/react/numeral';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useId, useRef, useState } from 'react';
import type { SubmitEvent } from 'react';

export default () => {
	const formId = useId();
	const headingRef = useRef<HTMLElement>(null);
	const [name, setName] = useState('');
	const [isCreating, setIsCreating] = useState(false);
	const [files, setFiles] = useState<Array<{ id: number; name: string }>>([]);

	// Runs only when the name is valid. The field shows its own error.
	function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
		event.preventDefault();
		setFiles([...files, { id: files.length + 1, name: name.trim() }]);
		setName('');
		setIsCreating(false);
		// The first file replaces the button that opened the dialog.
		if (files.length === 0) requestAnimationFrame(() => headingRef.current?.focus());
	}

	return (
		<Stack gap="space.24" marginInline="auto" style={{ maxInlineSize: '48rem' }}>
			<Cluster gap="space.16" justifyContent="space-between">
				<Heading level={2} ref={headingRef} tabIndex={-1}>
					Refinement files
				</Heading>
				{files.length > 0 ? (
					<Button onPress={() => setIsCreating(true)} prominence="high">
						New file
					</Button>
				) : null}
			</Cluster>
			{files.length === 0 ? (
				<Box
					alignItems="center"
					borderColor="control"
					borderRadius="surface"
					borderStyle="dashed"
					borderWidth="thin"
					display="flex"
					flexDirection="column"
					gap="space.24"
					paddingBlock="space.64"
					paddingInline="space.24"
				>
					<Stack alignItems="center" gap="space.16" style={{ maxInlineSize: '24rem' }}>
						<Heading level={3} textAlign="center" typography="heading4">
							Open your first file
						</Heading>
						<Text color="secondary" elementType="p" textAlign="center">
							“It doesn’t make sense till you see it, and it takes a while to see.”
						</Text>
					</Stack>
					<Button
						onPress={() => setIsCreating(true)}
						prominence="high"
						startContent={<Icon name="add" />}
					>
						New file
					</Button>
				</Box>
			) : (
				<Stack elementType="ul" listStyle="none" margin="0" padding="0">
					{files.map((file) => (
						<Box
							borderBlockStartWidth="thin"
							borderColor="decorative"
							borderStyle="solid"
							borderWidth="none"
							elementType="li"
							key={file.id}
							paddingBlock="space.16"
						>
							<Cluster gap="space.12" justifyContent="space-between">
								<Text fontWeight="emphasis" style={{ overflowWrap: 'anywhere' }}>
									{file.name}
								</Text>
								<Text color="secondary">
									<Numeral color="secondary" format="percent" shouldDisableTrim value={0} /> refined
								</Text>
							</Cluster>
						</Box>
					))}
				</Stack>
			)}
			<Dialog
				actions={
					<>
						<Button prominence="low" slot="close">
							Cancel
						</Button>
						<Button form={formId} prominence="high" type="submit">
							Create file
						</Button>
					</>
				}
				isOpen={isCreating}
				onOpenChange={setIsCreating}
				title="New file"
			>
				<Form id={formId} onSubmit={handleSubmit}>
					<TextInputField
						autoComplete="off"
						description="Refiners often use a place name, such as Siena."
						isRequired
						label="File name"
						name="name"
						onChange={setName}
						// A name made of spaces passes `isRequired`.
						validate={(value) =>
							value && !value.trim() ? 'Enter a name with letters or numbers.' : null
						}
						value={name}
					/>
				</Form>
			</Dialog>
		</Stack>
	);
};
