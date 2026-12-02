import { AlertDialog, DialogTrigger } from '@luke-ui/react/alert-dialog';
import { Button } from '@luke-ui/react/button';

export default () => {
	return (
		<DialogTrigger>
			<Button tone="danger">Delete item</Button>
			<AlertDialog
				confirmAction={({ close }) => close()}
				confirmLabel="Delete"
				description="This cannot be undone."
				title="Delete item?"
			/>
		</DialogTrigger>
	);
};
