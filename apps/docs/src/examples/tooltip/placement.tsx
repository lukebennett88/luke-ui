import { IconButton } from '@luke-ui/react/icon-button';
import { Tooltip } from '@luke-ui/react/tooltip';
import { Comparison, ComparisonItem } from '#docs';

export default () => {
	return (
		<Comparison>
			{(['top', 'bottom', 'start', 'end'] as const).map((placement) => (
				<ComparisonItem key={placement} label={placement}>
					<Tooltip content="Copy to clipboard" placement={placement}>
						{({ getTriggerProps }) => (
							<IconButton aria-label="Copy" icon="copy" {...getTriggerProps()} />
						)}
					</Tooltip>
				</ComparisonItem>
			))}
		</Comparison>
	);
};
