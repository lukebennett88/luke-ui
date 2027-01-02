import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { IconLink } from '@luke-ui/react/icon-link';
import { Tooltip } from '@luke-ui/react/tooltip';
import { useRef } from 'react';

export default () => {
	const searchRef = useRef<HTMLAnchorElement>(null);

	return (
		<Cluster gap="space.8">
			<Button onPress={() => searchRef.current?.focus()}>Move focus to Search</Button>
			<Tooltip content="Search every guide">
				{({ getTriggerProps }) => (
					<IconLink
						aria-label="Search"
						href="/docs/installation"
						icon="search"
						{...getTriggerProps({ ref: searchRef })}
					/>
				)}
			</Tooltip>
		</Cluster>
	);
};
