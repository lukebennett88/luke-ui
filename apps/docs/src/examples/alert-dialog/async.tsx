import { AlertDialog, DialogTrigger } from '@luke-ui/react/alert-dialog';
import { Button } from '@luke-ui/react/button';
import { Text } from '@luke-ui/react/text';
import { useState } from 'react';

export default () => {
	const [error, setError] = useState<string>();

	return (
		<DialogTrigger onOpenChange={() => setError(undefined)}>
			<Button tone="danger">Delete item</Button>
			<AlertDialog
				confirmAction={async ({ close }) => {
					setError(undefined);
					try {
						await deleteItem();
						close();
					} catch {
						setError('The item could not be deleted. Try again.');
					}
				}}
				confirmLabel="Delete"
				description="This cannot be undone."
				title="Delete item?"
			>
				{error ? (
					<Text color="danger" elementType="p" role="alert">
						{error}
					</Text>
				) : null}
			</AlertDialog>
		</DialogTrigger>
	);
};

let attempts = 0;

/** Fails every other attempt, so the example shows both outcomes. */
function deleteItem() {
	attempts += 1;
	const shouldFail = attempts % 2 === 1;
	return new Promise<void>((resolve, reject) => {
		setTimeout(() => (shouldFail ? reject(new Error('Delete failed')) : resolve()), 1200);
	});
}
