import { Link } from '@luke-ui/react/link';
import { Text } from '@luke-ui/react/text';
import { ComparisonRow, ComparisonTable } from '#docs';

export default () => {
	return (
		<ComparisonTable columns={['Low', 'Standard', 'High']} corner="Appearance">
			<ComparisonRow label="Text">
				<Text>
					Open the{' '}
					<Link href="#example-destination" prominence="low">
						example destination
					</Link>
					.
				</Text>
				<Text>
					Open the <Link href="#example-destination">example destination</Link>.
				</Text>
				{null}
			</ComparisonRow>
			<ComparisonRow label="Button">
				<Link appearance="button" href="#example-destination" prominence="low">
					Example destination
				</Link>
				<Link appearance="button" href="#example-destination">
					Example destination
				</Link>
				<Link appearance="button" href="#example-destination" prominence="high">
					Example destination
				</Link>
			</ComparisonRow>
		</ComparisonTable>
	);
};
