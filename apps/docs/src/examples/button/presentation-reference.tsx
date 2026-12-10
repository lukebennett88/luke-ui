import { Button } from '@luke-ui/react/button';
import { Stack } from '@luke-ui/react/stack';
import { ComparisonRow, ComparisonTable } from '#docs';

const prominences = ['Low', 'Standard', 'High'];

export default () => {
	return (
		<Stack gap="space.32">
			<ComparisonTable
				caption="Button appearance by tone and prominence"
				columns={prominences}
				corner="Button"
			>
				<ComparisonRow label="Neutral">
					<Button prominence="low">Button</Button>
					<Button>Button</Button>
					<Button prominence="high">Button</Button>
				</ComparisonRow>
				<ComparisonRow label="Danger">
					<Button prominence="low" tone="danger">
						Button
					</Button>
					<Button tone="danger">Button</Button>
					<Button prominence="high" tone="danger">
						Button
					</Button>
				</ComparisonRow>
			</ComparisonTable>
			<ComparisonTable
				caption="Text button appearance by tone and prominence"
				columns={prominences}
				corner="Text"
			>
				<ComparisonRow label="Neutral">
					<Button appearance="text" prominence="low">
						Button
					</Button>
					<Button appearance="text">Button</Button>
					<Button appearance="text" prominence="high">
						Button
					</Button>
				</ComparisonRow>
				<ComparisonRow label="Danger">
					<Button appearance="text" prominence="low" tone="danger">
						Button
					</Button>
					<Button appearance="text" tone="danger">
						Button
					</Button>
					{null}
				</ComparisonRow>
			</ComparisonTable>
		</Stack>
	);
};
