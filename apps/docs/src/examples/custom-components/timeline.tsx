import { Box } from '@luke-ui/react/box';
import { Text } from '@luke-ui/react/text';
import * as styles from '../../samples/custom-components/timeline.css';

export default () => {
	return (
		<Box elementType="ol" listStyle="none" margin="0" padding="0" role="list">
			<li className={styles.step}>
				<Text>Draft</Text>
			</li>
			<li className={styles.step}>
				<Text>In review</Text>
			</li>
			<li className={styles.step}>
				<Text>Published</Text>
			</li>
		</Box>
	);
};
