import { useState } from 'react';
import { SaveButton } from '../../samples/custom-components/save-button';
import type { SaveStatus } from '../../samples/custom-components/save-button';

export default () => {
	const [status, setStatus] = useState<SaveStatus>('idle');

	async function handlePress() {
		setStatus('saving');
		await new Promise((resolve) => {
			setTimeout(resolve, 1500);
		});
		setStatus('saved');
	}

	return <SaveButton onPress={() => void handlePress()} status={status} />;
};
