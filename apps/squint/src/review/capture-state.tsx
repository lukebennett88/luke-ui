import { Icon, createIcon } from '@luke-ui/react/icon';
import * as styles from './review.css.js';
import type { SeenState } from './seen-store.js';

export const FlagIcon = createIcon({
	path: (
		<path
			d="M5 21V4m0 1c4-4 9 4 14 0v10c-5 4-10-4-14 0"
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth={1.5}
		/>
	),
});

export function captureStateLabel(state: SeenState, isFlagged: boolean) {
	if (isFlagged) return 'Flagged';
	if (state === 'seen') return 'Viewed';
	if (state === 'changed') return 'Changed since viewed';
	return 'Unreviewed';
}

export function CaptureStateMark({ state, isFlagged }: { isFlagged: boolean; state: SeenState }) {
	const kind = isFlagged ? 'flagged' : state;
	return (
		<span aria-hidden="true" className={styles.captureStateMark} data-state={kind}>
			{kind === 'flagged' ? <FlagIcon size="xsmall" /> : null}
			{kind === 'seen' ? <Icon name="check" size="xsmall" /> : null}
		</span>
	);
}
