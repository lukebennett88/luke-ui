import { Button } from '@luke-ui/react/button';
import { Dialog, DialogActions, DialogTrigger } from '@luke-ui/react/dialog';
import { Form } from '@luke-ui/react/form';
import { Stack } from '@luke-ui/react/stack';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useActionState, useState } from 'react';

export default () => {
	const [isOpen, setIsOpen] = useState(false);
	const [, formAction, isPending] = useActionState(async (_state: null, formData: FormData) => {
		await save(formData);
		setIsOpen(false);
		return null;
	}, null);

	return (
		<DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
			<Button>Open dialog</Button>
			<Dialog isPending={isPending} title="Example dialog">
				<Form action={formAction}>
					<Stack gap="space.24">
						<TextInputField isRequired label="Example field" name="example" />
						<DialogActions>
							<Button prominence="low" slot="close">
								Cancel
							</Button>
							<Button isPending={isPending} prominence="high" type="submit">
								Save changes
							</Button>
						</DialogActions>
					</Stack>
				</Form>
			</Dialog>
		</DialogTrigger>
	);
};

async function save(_formData: FormData) {
	await new Promise((resolve) => {
		setTimeout(resolve, 1200);
	});
}
