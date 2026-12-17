import { IconButton } from '@luke-ui/react/icon-button';
import { ComparisonRow, ComparisonTable } from '#docs';

export default () => {
	return (
		<ComparisonTable
			caption="Icon button tone by prominence"
			columns={['Low', 'Standard', 'High']}
			corner="Tone"
		>
			<ComparisonRow label="Neutral">
				<IconButton aria-label="Add" icon="add" prominence="low" tone="neutral" />
				<IconButton aria-label="Add" icon="add" tone="neutral" />
				<IconButton aria-label="Add" icon="add" prominence="high" tone="neutral" />
			</ComparisonRow>
			<ComparisonRow label="Danger">
				<IconButton aria-label="Delete" icon="delete" prominence="low" tone="danger" />
				<IconButton aria-label="Delete" icon="delete" tone="danger" />
				<IconButton aria-label="Delete" icon="delete" prominence="high" tone="danger" />
			</ComparisonRow>
		</ComparisonTable>
	);
};
