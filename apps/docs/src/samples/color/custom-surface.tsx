import { Box } from '@luke-ui/react/box';
import { Heading } from '@luke-ui/react/heading';
import { Text } from '@luke-ui/react/text';

export function AccentCard() {
	return (
		<Box backgroundColor="accent.solid" className="card">
			<Heading>Example heading</Heading>
			<Text>Inherits the fill's readable colour.</Text>
		</Box>
	);
}
