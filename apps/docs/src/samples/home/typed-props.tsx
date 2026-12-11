import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';

export function SaveBar() {
	return (
		<Box padding="space.16">
			<Button prominence="high">Save changes</Button>
			{/* @ts-expect-error: "loud" is not a prominence */}
			<Button prominence="loud">Save changes</Button>
		</Box>
	);
}
