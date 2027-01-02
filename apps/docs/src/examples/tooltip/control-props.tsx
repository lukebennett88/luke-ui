import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { IconButton } from '@luke-ui/react/icon-button';
import { Tooltip } from '@luke-ui/react/tooltip';
import { useRef } from 'react';

export default () => {
	const copyRef = useRef<HTMLButtonElement>(null);

	return (
		<Cluster gap="space.8">
			<Button onPress={() => copyRef.current?.focus()}>Move focus to Copy</Button>
			<Tooltip content="Copy to clipboard">
				{({ getTriggerProps }) => (
					<IconButton aria-label="Copy" icon="copy" {...getTriggerProps({ ref: copyRef })} />
				)}
			</Tooltip>
		</Cluster>
	);
};
