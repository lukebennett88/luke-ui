import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Link } from '@luke-ui/react/link';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';

// Point each `href` at a page in your application.
const suggestions = [
	{
		description: '“They’ll be sort of disconcerting, scary.”',
		href: '#macrodata-refinement',
		label: 'Macrodata Refinement',
	},
	{
		description: '“Your outie likes the sound of radar.”',
		href: '#wellness',
		label: 'Wellness',
	},
	{
		description: '“Rise up from your deathbed and sally forth.”',
		href: '#handbook',
		label: 'Employee handbook',
	},
];

export default () => {
	return (
		<Stack
			elementType="main"
			gap="space.40"
			marginInline="auto"
			paddingBlock="space.48"
			style={{ maxInlineSize: '36rem' }}
		>
			<Stack gap="space.24">
				<Heading level={1}>We can’t find that page</Heading>
				<Text color="secondary" elementType="p" typography="lead">
					The address may be wrong, or the page may have moved.
				</Text>
				<Cluster>
					<Link appearance="button" href="#home" prominence="high">
						Go to the home page
					</Link>
				</Cluster>
			</Stack>
			<Stack gap="space.16">
				<Heading level={2} typography="heading4">
					Try one of these pages
				</Heading>
				<Stack elementType="ul" listStyle="none" margin="0" padding="0">
					{suggestions.map((suggestion) => (
						<Box
							borderBlockStartWidth="thin"
							borderColor="decorative"
							borderStyle="solid"
							borderWidth="none"
							elementType="li"
							key={suggestion.href}
							paddingBlock="space.16"
						>
							<Lockup gap="space.12" railAlignment="center">
								<LockupBody>
									<Stack alignItems="start" gap="space.12">
										<Link href={suggestion.href}>{suggestion.label}</Link>
										<Text color="secondary" elementType="p">
											{suggestion.description}
										</Text>
									</Stack>
								</LockupBody>
								<LockupRail>
									<Icon name="chevronRight" size="small" />
								</LockupRail>
							</Lockup>
						</Box>
					))}
				</Stack>
			</Stack>
		</Stack>
	);
};
