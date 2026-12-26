import { Icon } from '@luke-ui/react/icon';
import { Text } from '@luke-ui/react/text';
import {
	ProgressList,
	ProgressListItem,
	ProgressListItemContent,
} from 'react-aria-components/ProgressList';
import type { ProgressListItemRenderProps } from 'react-aria-components/ProgressList';
import * as styles from '../../samples/custom-components/timeline.css';

interface TimelineStepProps {
	children: string;
	id: string;
}

function getState({ isCompleted, isCurrent }: ProgressListItemRenderProps) {
	if (isCompleted) return 'completed';
	return isCurrent ? 'current' : 'upcoming';
}

function TimelineStep({ children, id }: TimelineStepProps) {
	return (
		<ProgressListItem className={styles.step} id={id}>
			{(renderProps) => {
				const state = getState(renderProps);
				return (
					<ProgressListItemContent className={styles.content[state]}>
						<span aria-hidden className={styles.marker[state]}>
							{state === 'completed' ? <Icon name="check" size="xsmall" /> : null}
						</span>
						<Text
							color={state === 'upcoming' ? 'secondary' : 'primary'}
							fontWeight={state === 'current' ? 'emphasis' : 'body'}
						>
							{children}
						</Text>
					</ProgressListItemContent>
				);
			}}
		</ProgressListItem>
	);
}

export default () => {
	return (
		<ProgressList aria-label="Publishing" className={styles.timeline} selectedKey="review">
			<TimelineStep id="draft">Draft</TimelineStep>
			<TimelineStep id="review">In review</TimelineStep>
			<TimelineStep id="published">Published</TimelineStep>
		</ProgressList>
	);
};
