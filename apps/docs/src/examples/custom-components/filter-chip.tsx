import { Cluster } from '@luke-ui/react/cluster';
import { FilterChip } from '../../samples/custom-components/filter-chip';

export default () => {
	return (
		<Cluster gap="space.8">
			<FilterChip>Unread</FilterChip>
			<FilterChip defaultSelected>Flagged</FilterChip>
			<FilterChip isDisabled>Archived</FilterChip>
		</Cluster>
	);
};
