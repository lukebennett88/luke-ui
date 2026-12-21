import { Button } from '@luke-ui/react/button';
import { Dialog, DialogTrigger } from '@luke-ui/react/dialog';
import { Form } from '@luke-ui/react/form';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useActionState, useId, useState } from 'react';

export default () => {
	const formId = useId();
	const [isOpen, setIsOpen] = useState(false);
	const [, formAction, isPending] = useActionState(async (_state: null, formData: FormData) => {
		await save(formData);
		setIsOpen(false);
		return null;
	}, null);

	return (
		<DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
			<Button>Open dialog</Button>
			<Dialog
				actions={
					<>
						<Button prominence="low" slot="close">
							Cancel
						</Button>
						<Button form={formId} isPending={isPending} prominence="high" type="submit">
							Save changes
						</Button>
					</>
				}
				isPending={isPending}
				title="Example dialog"
			>
				<Form action={formAction} id={formId}>
					<TextInputField isRequired label="Example field" name="example" />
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
