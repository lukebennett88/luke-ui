import { Button } from '@luke-ui/react/button';
import { Dialog } from '@luke-ui/react/dialog';
import { Text } from '@luke-ui/react/text';
import { useState } from 'react';

export default () => {
	const [isOpen, setIsOpen] = useState(false);

	return (
		<>
			<Button onPress={() => setIsOpen(true)}>Open dialog</Button>
			<Dialog
				actions={
					<Button prominence="high" slot="close">
						Close
					</Button>
				}
				isOpen={isOpen}
				onOpenChange={setIsOpen}
				title="Example dialog"
			>
				<Text elementType="p">Dialog content.</Text>
			</Dialog>
		</>
	);
};
