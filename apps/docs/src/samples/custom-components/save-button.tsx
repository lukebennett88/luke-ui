import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/primitives/button';

const labels = { idle: 'Save changes', saved: 'Saved', saving: 'Saving…' };

export type SaveStatus = keyof typeof labels;

interface SaveButtonProps {
	onPress: () => void;
	status: SaveStatus;
}

export function SaveButton({ onPress, status }: SaveButtonProps) {
	return (
		<Button isPending={status === 'saving'} onPress={onPress} prominence="high">
			{/* Every label shares one grid cell, so the button is always as wide as the longest. */}
			<Box display="grid" elementType="span" justifyItems="center">
				{Object.entries(labels).map(([key, label]) => (
					<span
						key={key}
						style={{ gridArea: '1 / 1', visibility: key === status ? 'visible' : 'hidden' }}
					>
						{label}
					</span>
				))}
			</Box>
		</Button>
	);
}
