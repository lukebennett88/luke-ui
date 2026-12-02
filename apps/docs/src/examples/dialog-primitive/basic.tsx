import { Button } from '@luke-ui/react/button';
import {
	DialogActions,
	DialogContent,
	DialogHeader,
	DialogOverlay,
	DialogSurface,
	DialogTrigger,
} from '@luke-ui/react/primitives/dialog';
import { Stack } from '@luke-ui/react/stack';

export default () => {
	return (
		<DialogTrigger>
			<Button>Open dialog</Button>
			<DialogOverlay isDismissable>
				<DialogSurface>
					<DialogContent>
						<Stack gap="space.24">
							<DialogHeader description="Dialog description." title="Example dialog" />
							<DialogActions>
								<Button prominence="high" slot="close">
									Close
								</Button>
							</DialogActions>
						</Stack>
					</DialogContent>
				</DialogSurface>
			</DialogOverlay>
		</DialogTrigger>
	);
};
