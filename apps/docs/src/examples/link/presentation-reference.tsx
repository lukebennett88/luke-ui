import { Link } from '@luke-ui/react/link';
import { Text } from '@luke-ui/react/text';
import { ComparisonRow, ComparisonTable } from '#docs';

/** Prose may wrap inside a table cell, down to a readable width. */
const proseStyle = { minInlineSize: '10rem', whiteSpace: 'normal' } as const;

export default () => {
	return (
		<ComparisonTable
			caption="Link appearance by prominence"
			columns={['Low', 'Standard', 'High']}
			corner="Appearance"
		>
			<ComparisonRow label="Text">
				<Text style={proseStyle}>
					Open the{' '}
					<Link href="#example-destination" prominence="low">
						example destination
					</Link>
					.
				</Text>
				<Text style={proseStyle}>
					Open the <Link href="#example-destination">example destination</Link>.
				</Text>
				{null}
			</ComparisonRow>
			<ComparisonRow label="Button">
				<Link appearance="button" href="#example-destination" prominence="low">
					Open page
				</Link>
				<Link appearance="button" href="#example-destination">
					Open page
				</Link>
				<Link appearance="button" href="#example-destination" prominence="high">
					Open page
				</Link>
			</ComparisonRow>
		</ComparisonTable>
	);
};
