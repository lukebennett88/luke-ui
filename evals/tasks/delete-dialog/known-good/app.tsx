import { AlertDialog, DialogTrigger } from '@luke-ui/react/alert-dialog';
import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Heading } from '@luke-ui/react/heading';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { useState } from 'react';
import { deleteProject } from './delete-project';

export function App() {
	const [hasFailed, setHasFailed] = useState(false);
	const [isDeleted, setIsDeleted] = useState(false);

	return (
		<Box elementType="main" padding="space.24">
			<Stack alignItems="start" gap="space.24">
				<Heading level={1}>Website redesign</Heading>
				<DialogTrigger onOpenChange={() => setHasFailed(false)}>
					<Button tone="danger">Delete project</Button>
					<AlertDialog
						confirmAction={async ({ close }) => {
							setHasFailed(false);
							try {
								await deleteProject();
								setIsDeleted(true);
								close();
							} catch {
								setHasFailed(true);
							}
						}}
						confirmLabel="Delete"
						description="This removes the project and its files for everyone. This cannot be undone."
						title="Delete Website redesign?"
					>
						{hasFailed ? (
							<Text color="danger" elementType="p" role="alert">
								The project could not be deleted.
							</Text>
						) : null}
					</AlertDialog>
				</DialogTrigger>
				<Text elementType="p" role="status">
					{isDeleted ? 'Project deleted.' : null}
				</Text>
			</Stack>
		</Box>
	);
}
