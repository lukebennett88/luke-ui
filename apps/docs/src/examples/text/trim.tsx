import { Box } from '@luke-ui/react/box';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { useState } from 'react';

export default () => {
	const [isTrimmed, setIsTrimmed] = useState(true);

	return (
		<Stack gap="space.16">
			<CheckboxField isSelected={isTrimmed} label="Trim text" onChange={setIsTrimmed} />
			<Box
				backgroundColor="surface.subdued"
				borderBlockEndWidth="thin"
				borderBlockStartWidth="thin"
				borderColor="decorative"
				borderStyle="dashed"
				borderWidth="none"
				paddingInline="space.12"
			>
				<Text elementType="div" shouldDisableTrim={!isTrimmed} typography="display">
					Aa
				</Text>
			</Box>
		</Stack>
	);
};
