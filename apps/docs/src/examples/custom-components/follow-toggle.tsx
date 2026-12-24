import { Cluster } from '@luke-ui/react/cluster';
import { FollowToggle } from '../../samples/custom-components/follow-toggle';

export default () => {
	return (
		<Cluster gap="space.8">
			<FollowToggle>Releases</FollowToggle>
			<FollowToggle defaultSelected>Discussions</FollowToggle>
			<FollowToggle isDisabled>Archive</FollowToggle>
		</Cluster>
	);
};
