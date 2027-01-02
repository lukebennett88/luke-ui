import { IconButton } from '@luke-ui/react/icon-button';
import { Tooltip } from '@luke-ui/react/tooltip';

export default () => {
	return (
		<Tooltip content="Copy to clipboard">
			{({ getTriggerProps }) => <IconButton aria-label="Copy" icon="copy" {...getTriggerProps()} />}
		</Tooltip>
	);
};
