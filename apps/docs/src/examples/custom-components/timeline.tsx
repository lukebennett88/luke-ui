import { Text } from '@luke-ui/react/text';
import * as styles from '../../samples/custom-components/timeline.css';

export default () => {
	return (
		<ol className={styles.timeline}>
			<li className={styles.step}>
				<Text>Draft</Text>
			</li>
			<li className={styles.step}>
				<Text>In review</Text>
			</li>
			<li className={styles.step}>
				<Text>Published</Text>
			</li>
		</ol>
	);
};
