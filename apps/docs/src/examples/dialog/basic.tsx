import { Button } from '@luke-ui/react/button';
import { Dialog, DialogActions, DialogTrigger } from '@luke-ui/react/dialog';
import { Text } from '@luke-ui/react/text';

export default () => {
	return (
		<DialogTrigger>
			<Button>Open dialog</Button>
			<Dialog description="Dialog description." isDismissable title="Example dialog">
				<Text elementType="p">Dialog content.</Text>
				<DialogActions>
					<Button prominence="high" slot="close">
						Close
					</Button>
				</DialogActions>
			</Dialog>
		</DialogTrigger>
	);
};
