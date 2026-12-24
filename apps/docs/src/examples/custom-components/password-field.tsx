import { Box } from '@luke-ui/react/box';
import { Link } from '@luke-ui/react/link';
import { FieldError, FieldLabel } from '@luke-ui/react/primitives/field';
import { TextInput, TextInputRoot } from '@luke-ui/react/primitives/text-input';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';

export default () => {
	return (
		<TextInputRoot autoComplete="current-password" name="password" type="password">
			<Stack gap="space.8">
				<Box display="flex" gap="space.8" justifyContent="space-between">
					<FieldLabel>Password</FieldLabel>
					<Text slot={null} typography="label">
						<Link href="#reset-password">Reset password</Link>
					</Text>
				</Box>
				<TextInput />
				<FieldError />
			</Stack>
		</TextInputRoot>
	);
};
