import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { useState } from 'react';
import { FeedbackForm } from '../../samples/custom-components/feedback-form';

export default () => {
	const [status, setStatus] = useState('');

	return (
		<Stack gap="space.16">
			<FeedbackForm onSend={() => setStatus('Feedback sent.')} />
			<Text color="secondary" elementType="p" isVisuallyHidden={!status} role="status">
				{status}
			</Text>
		</Stack>
	);
};
