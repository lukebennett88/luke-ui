import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Heading } from '@luke-ui/react/heading';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import * as styles from './review-panel.css.js';

type ReviewPanelProps = {
	flags: ReadonlyArray<{ id: string; label: string }>;
	onFlagSelect: (captureId: string) => void;
	total: number;
	viewed: number;
};

/** How far the reviewer has got, and the captures they flagged. Both stay in this browser. */
export function ReviewPanel({ flags, onFlagSelect, total, viewed }: ReviewPanelProps) {
	const reviewed = viewed + flags.length;
	return (
		<Box
			aria-labelledby="review-panel-title"
			backgroundColor="surface.subdued"
			className={styles.panel}
			display="flex"
			elementType="section"
			flexDirection="column"
			gap="space.24"
			minInlineSize="0"
			padding={{ initial: 'space.16', bp768: 'space.24' }}
		>
			<Heading id="review-panel-title" level={2} typography="heading3">
				Review summary
			</Heading>
			<Text color="secondary" elementType="p" typography="label">
				{`${reviewed} of ${total} reviewed · ${total - reviewed} unreviewed`}
			</Text>
			{flags.length > 0 ? (
				<Stack gap="space.8">
					<Heading level={3} typography="label">
						Flagged captures
					</Heading>
					<Text color="secondary" elementType="p" typography="label">
						Flags stay in this browser.
					</Text>
					<Stack
						aria-label="Flagged captures"
						elementType="ul"
						gap="space.4"
						listStyle="none"
						margin="0"
						paddingInlineStart="0"
					>
						{flags.map((flag) => (
							<li key={flag.id}>
								<Button
									aria-label={`Inspect ${flag.label}`}
									className={styles.flagButton}
									onPress={() => onFlagSelect(flag.id)}
									prominence="low"
								>
									<span className={styles.flagLabel}>{flag.label}</span>
								</Button>
							</li>
						))}
					</Stack>
				</Stack>
			) : null}
		</Box>
	);
}
