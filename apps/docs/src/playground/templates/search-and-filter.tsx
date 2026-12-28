import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { Cluster } from '@luke-ui/react/cluster';
import { Form } from '@luke-ui/react/form';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { useState } from 'react';

const teams = [
	{ id: 'all', label: 'All teams' },
	{ id: 'design', label: 'Design' },
	{ id: 'engineering', label: 'Engineering' },
	{ id: 'support', label: 'Support' },
];

const teammates = [
	{ isAvailable: true, name: 'Amelia Tran', role: 'Support lead', team: 'support' },
	{ isAvailable: false, name: 'Ben Okafor', role: 'Frontend engineer', team: 'engineering' },
	{ isAvailable: true, name: 'Chloe Martin', role: 'Product designer', team: 'design' },
	{ isAvailable: true, name: 'Daniel Rossi', role: 'Platform engineer', team: 'engineering' },
	{ isAvailable: false, name: 'Hana Suzuki', role: 'Researcher', team: 'design' },
	{ isAvailable: true, name: 'Marcus Lee', role: 'Support specialist', team: 'support' },
];

const noFilters = { isAvailable: false, query: '', team: 'all' };

export default () => {
	const [filters, setFilters] = useState(noFilters);

	const query = filters.query.trim().toLowerCase();
	const results = teammates.filter((teammate) => {
		if (filters.isAvailable && !teammate.isAvailable) return false;
		if (filters.team !== 'all' && filters.team !== teammate.team) return false;
		return `${teammate.name} ${teammate.role}`.toLowerCase().includes(query);
	});

	return (
		<Stack gap="space.24" marginInline="auto" style={{ maxInlineSize: '40rem' }}>
			<Heading level={2}>Find a teammate</Heading>
			{/* Results update as the filters change, so Enter has nothing to submit. */}
			<Form
				aria-label="Filter teammates"
				onSubmit={(event) => event.preventDefault()}
				role="search"
			>
				<Stack gap="space.16">
					<Grid columns={{ initial: 1, bp640: '2fr 1fr' }} gap="space.16">
						<TextInputField
							label="Name or role"
							onChange={(value) => setFilters({ ...filters, query: value })}
							prefix={<Icon name="search" size="small" />}
							type="search"
							value={filters.query}
						/>
						<SelectField
							items={teams}
							label="Team"
							onChange={(team) => setFilters({ ...filters, team: team ?? 'all' })}
							value={filters.team}
						>
							{(item) => <SelectItem>{item.label}</SelectItem>}
						</SelectField>
					</Grid>
					<Cluster gap="space.16" justifyContent="space-between">
						<CheckboxField
							isSelected={filters.isAvailable}
							label="Available now"
							onChange={(isAvailable) => setFilters({ ...filters, isAvailable })}
						/>
						<Button onPress={() => setFilters(noFilters)} size="small">
							Clear filters
						</Button>
					</Cluster>
				</Stack>
			</Form>
			<Stack gap="space.16">
				<Text color="secondary" elementType="p" role="status">
					{results.length === 0
						? 'No teammates match. Try another name, or clear the filters.'
						: `Showing ${results.length} of ${teammates.length}`}
				</Text>
				<Stack elementType="ul" listStyle="none" margin="0" padding="0">
					{results.map((teammate) => (
						<Box
							borderBlockStartWidth="thin"
							borderColor="decorative"
							borderStyle="solid"
							borderWidth="none"
							elementType="li"
							key={teammate.name}
							paddingBlock="space.16"
						>
							<Cluster gap="space.12" justifyContent="space-between">
								<Stack gap="space.12">
									<Text fontWeight="emphasis">{teammate.name}</Text>
									<Text color="secondary">{teammate.role}</Text>
								</Stack>
								<Box
									backgroundColor={teammate.isAvailable ? 'success.subtle' : 'neutral.subtle'}
									borderRadius="full"
									paddingBlock="space.8"
									paddingInline="space.12"
								>
									<Text elementType="p" typography="caption">
										{teammate.isAvailable ? 'Available' : 'Away'}
									</Text>
								</Box>
							</Cluster>
						</Box>
					))}
				</Stack>
			</Stack>
		</Stack>
	);
};
