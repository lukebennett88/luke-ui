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

const departments = [
	{ id: 'all', label: 'All departments' },
	{ id: 'mdr', label: 'Macrodata Refinement' },
	{ id: 'od', label: 'Optics and Design' },
	{ id: 'wellness', label: 'Wellness' },
];

const colleagues = [
	{ department: 'mdr', isAvailable: true, name: 'Mark S.', role: 'Department chief' },
	{ department: 'mdr', isAvailable: true, name: 'Helly R.', role: 'Refiner' },
	{ department: 'mdr', isAvailable: false, name: 'Irving B.', role: 'Refiner' },
	{ department: 'mdr', isAvailable: true, name: 'Dylan G.', role: 'Refiner of the quarter' },
	{ department: 'od', isAvailable: false, name: 'Burt G.', role: 'Department chief' },
	{ department: 'wellness', isAvailable: true, name: 'Ms. Casey', role: 'Wellness counsellor' },
];

const noFilters = { isAvailable: false, query: '', department: 'all' };

export default () => {
	const [filters, setFilters] = useState(noFilters);

	const query = filters.query.trim().toLowerCase();
	const results = colleagues.filter((colleague) => {
		if (filters.isAvailable && !colleague.isAvailable) return false;
		if (filters.department !== 'all' && filters.department !== colleague.department) return false;
		return `${colleague.name} ${colleague.role}`.toLowerCase().includes(query);
	});

	return (
		<Stack gap="space.24" marginInline="auto" style={{ maxInlineSize: '40rem' }}>
			<Heading level={2}>Find a colleague</Heading>
			{/* Results update as the filters change, so Enter has nothing to submit. */}
			<Form
				aria-label="Filter colleagues"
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
							items={departments}
							label="Department"
							onChange={(department) => setFilters({ ...filters, department: department ?? 'all' })}
							value={filters.department}
						>
							{(item) => <SelectItem>{item.label}</SelectItem>}
						</SelectField>
					</Grid>
					<Cluster gap="space.16" justifyContent="space-between">
						<CheckboxField
							isSelected={filters.isAvailable}
							label="At their desk"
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
						? 'No colleagues match. Try another name, or clear the filters.'
						: `Showing ${results.length} of ${colleagues.length}`}
				</Text>
				<Stack elementType="ul" listStyle="none" margin="0" padding="0">
					{results.map((colleague) => (
						<Box
							borderBlockStartWidth="thin"
							borderColor="decorative"
							borderStyle="solid"
							borderWidth="none"
							elementType="li"
							key={colleague.name}
							paddingBlock="space.16"
						>
							<Cluster gap="space.12" justifyContent="space-between">
								<Stack gap="space.12">
									<Text fontWeight="emphasis">{colleague.name}</Text>
									<Text color="secondary">{colleague.role}</Text>
								</Stack>
								<Box
									backgroundColor={colleague.isAvailable ? 'success.subtle' : 'neutral.subtle'}
									borderRadius="full"
									paddingBlock="space.8"
									paddingInline="space.12"
								>
									<Text elementType="p" typography="caption">
										{colleague.isAvailable ? 'At their desk' : 'Away'}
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
