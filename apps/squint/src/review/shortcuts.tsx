import { Grid } from '@luke-ui/react/grid';
import { Kbd } from '@luke-ui/react/kbd';
import { Text } from '@luke-ui/react/text';
import { Fragment } from 'react';
import type { Shortcut } from './use-review-shortcuts.js';

export function ReviewShortcuts({ shortcuts }: { shortcuts: ReadonlyArray<Shortcut> }) {
	return (
		<Grid
			alignItems="center"
			columnGap="space.16"
			columns="max-content minmax(0, 1fr)"
			elementType="dl"
			margin="0"
			rowGap="space.8"
		>
			{shortcuts.map(({ display, keys, label }) => (
				<Fragment key={label}>
					<dt>
						<Kbd>{display ?? Object.keys(keys).join(' ')}</Kbd>
					</dt>
					<Text color="secondary" elementType="dd" typography="label">
						{label}
					</Text>
				</Fragment>
			))}
		</Grid>
	);
}
