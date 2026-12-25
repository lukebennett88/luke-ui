import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Text } from '@luke-ui/react/text';
import { useEffect, useEffectEvent, useState } from 'react';
import type { UndoOffer } from './review-state.js';
import * as styles from './review.css.js';

/** How long the offer to undo a mark stays, paused while it is hovered or focused. */
const UNDO_DURATION = 10_000;

type UndoToastProps = {
	/** The offer runs out. */
	onDismiss: () => void;
	offer: UndoOffer;
	onUndo: () => void;
};

/** The offer to undo the last review action. It leaves on its own unless it is held, or the next mark replaces it. */
export function UndoToast({ offer, onDismiss, onUndo }: UndoToastProps) {
	const dismiss = useEffectEvent(onDismiss);
	// Tracked apart, so the pointer leaving does not release a toast that still has focus. Both
	// outlast an offer, because the next one replaces it under the same pointer and focus.
	const [isHovered, setIsHovered] = useState(false);
	const [hasFocus, setHasFocus] = useState(false);
	const isHeld = isHovered || hasFocus;

	useEffect(() => {
		if (isHeld) return;
		const timer = window.setTimeout(() => dismiss(), UNDO_DURATION);
		return () => window.clearTimeout(timer);
	}, [isHeld, offer]);

	return (
		<Box
			backgroundColor="surface.raised"
			borderColor="control"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			boxShadow="floating"
			className={styles.toast}
			insetInlineEnd="space.16"
			paddingInlineStart="space.12"
			position="fixed"
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
			}}
			onFocus={() => setHasFocus(true)}
			onPointerEnter={() => setIsHovered(true)}
			onPointerLeave={() => setIsHovered(false)}
		>
			<Lockup gap="space.12" railAlignment="center">
				<LockupBody renderRoot={(domProps) => <Text {...domProps} lineClamp />}>
					{offer.label}
				</LockupBody>
				<LockupRail>
					<Button onPress={onUndo} prominence="low" size="small">
						Undo
					</Button>
				</LockupRail>
			</Lockup>
		</Box>
	);
}
