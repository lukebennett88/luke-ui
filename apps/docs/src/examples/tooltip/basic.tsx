import { IconLink } from '@luke-ui/react/icon-link';
import { Tooltip } from '@luke-ui/react/tooltip';

export default () => {
	return (
		<Tooltip content="Search every guide">
			{({ getTriggerProps }) => (
				<IconLink
					aria-label="Search"
					href="/docs/installation"
					icon="search"
					{...getTriggerProps()}
				/>
			)}
		</Tooltip>
	);
};
