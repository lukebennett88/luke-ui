import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';

interface FormActionsProps {
	isSaving?: boolean;
	onCancel: () => void;
}

export function FormActions({ isSaving, onCancel }: FormActionsProps) {
	return (
		<Cluster gap="space.8">
			<Button isPending={isSaving} prominence="high" type="submit">
				Save changes
			</Button>
			<Button onPress={onCancel} prominence="low">
				Cancel
			</Button>
		</Cluster>
	);
}
