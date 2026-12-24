import { Button } from '@luke-ui/react/button';
import { Cluster } from '@luke-ui/react/cluster';
import { Text } from '@luke-ui/react/text';
import { FloatingPanel } from '../../samples/custom-components/floating-panel';

export default () => {
	return (
		<FloatingPanel aria-label="Unsaved changes">
			<Cluster alignItems="center" gap="space.16" justifyContent="space-between">
				<Text>You have unsaved changes.</Text>
				<Cluster gap="space.8">
					<Button prominence="high">Save changes</Button>
					<Button prominence="low">Discard</Button>
				</Cluster>
			</Cluster>
		</FloatingPanel>
	);
};
