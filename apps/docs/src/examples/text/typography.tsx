import { Box } from '@luke-ui/react/box';
import { Grid } from '@luke-ui/react/grid';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { Fragment } from 'react';

const typographyStyles = (Object.keys(vars.font) as Array<keyof typeof vars.font>).filter(
	(key): key is Exclude<keyof typeof vars.font, 'family' | 'weight'> =>
		key !== 'family' && key !== 'weight',
);

export default () => {
	return (
		<Grid alignItems="end" columns="max-content minmax(0, 1fr)" elementType="dl" gap="space.12">
			{typographyStyles.map((typography) => (
				<Fragment key={typography}>
					<Text color="secondary" elementType="dt" typography="caption">
						{typography}
					</Text>
					<Box
						borderBlockEndWidth="thin"
						borderColor="decorative"
						borderStyle="dashed"
						borderWidth="none"
						elementType="dd"
					>
						<Text elementType="div" typography={typography}>
							Aa
						</Text>
					</Box>
				</Fragment>
			))}
		</Grid>
	);
};
