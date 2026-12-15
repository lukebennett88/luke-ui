import { Cluster } from '@luke-ui/react/cluster';
import { Icon } from '@luke-ui/react/icon';
import { Kbd } from '@luke-ui/react/kbd';
import { RadioField, RadioGroup } from '@luke-ui/react/radio-group';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import * as styles from './home-facts.css.js';

export function HomeAccessibilityDemo() {
	return (
		<Stack gap="space.24">
			<RadioGroup defaultValue="weekly" label="Email digest">
				<RadioField label="Daily" value="daily" />
				<RadioField label="Weekly" value="weekly" />
				<RadioField label="Never" value="never" />
			</RadioGroup>
			<Cluster className={styles.hints} gap="space.16">
				<Cluster alignItems="center" gap="space.8">
					<Kbd>Tab</Kbd>
					<Text color="secondary" typography="label">
						Focus the group
					</Text>
				</Cluster>
				<Cluster alignItems="center" gap="space.8">
					<Cluster className={styles.arrowKeys} gap="space.4">
						<Kbd>
							<Icon name="arrowUp" size="xsmall" title="Up arrow" />
						</Kbd>
						<Kbd>
							<Icon name="arrowDown" size="xsmall" title="Down arrow" />
						</Kbd>
					</Cluster>
					<Text color="secondary" typography="label">
						Change the selection
					</Text>
				</Cluster>
			</Cluster>
		</Stack>
	);
}
