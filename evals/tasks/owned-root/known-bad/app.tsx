import { Box } from '@luke-ui/react/box';
import { Heading } from '@luke-ui/react/heading';
import { Link } from '@luke-ui/react/link';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TrackedSection } from './tracked-section';

export function App() {
	return (
		<Box elementType="main" padding="space.24">
			<Stack gap="space.24">
				<Heading level={1}>Projects</Heading>
				<TrackedSection label="Website redesign" trackingId="project-card">
					<Box
						alignItems="start"
						backgroundColor="surface.raised"
						borderRadius="surface"
						display="flex"
						flexDirection="column"
						gap="space.12"
						padding="space.16"
					>
						<Heading level={2}>Website redesign</Heading>
						<Text elementType="p">12 of 20 tasks complete</Text>
						<Link href="/projects/42">Open project</Link>
					</Box>
				</TrackedSection>
			</Stack>
		</Box>
	);
}
