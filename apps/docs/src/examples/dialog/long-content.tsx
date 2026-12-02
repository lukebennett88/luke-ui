import { Button } from '@luke-ui/react/button';
import { Dialog, DialogActions, DialogTrigger } from '@luke-ui/react/dialog';
import { Prose } from '@luke-ui/react/prose';
import { Text } from '@luke-ui/react/text';

export default () => {
	return (
		<DialogTrigger>
			<Button>Open dialog</Button>
			<Dialog title="Example dialog">
				<Prose>
					{['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'].map(
						(ordinal) => (
							<Text elementType="p" key={ordinal}>
								{ordinal} example paragraph. The dialog holds enough of these to be taller than a
								short screen.
							</Text>
						),
					)}
				</Prose>
				<DialogActions>
					<Button prominence="high" slot="close">
						Close
					</Button>
				</DialogActions>
			</Dialog>
		</DialogTrigger>
	);
};
