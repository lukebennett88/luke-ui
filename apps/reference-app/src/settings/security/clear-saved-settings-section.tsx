import { AlertDialog, DialogTrigger } from '@luke-ui/react/alert-dialog';
import { Button } from '@luke-ui/react/button';
import { Text } from '@luke-ui/react/text';
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { DEFAULT_SETTINGS } from '../schemas.js';
import { settingsApi } from '../settings-api.js';
import { settingsQueryKey } from '../settings-query.js';
import { SettingsRow, SettingsSection, SettingsStatus } from '../settings-section.js';

const CLEAR_MUTATION_KEY = [...settingsQueryKey, 'clear'] as const;

type ClearSavedSettingsSectionProps = {
	onCleared: () => void;
};

export function ClearSavedSettingsSection({ onCleared }: ClearSavedSettingsSectionProps) {
	const queryClient = useQueryClient();
	const [isOpen, setIsOpen] = useState(false);
	const isOtherMutationPending =
		useIsMutating({
			mutationKey: settingsQueryKey,
			predicate: (mutation) => mutation.options.mutationKey?.[1] !== 'clear',
		}) > 0;
	const mutation = useMutation({
		mutationFn: () => settingsApi.clearLocalSettings(),
		mutationKey: CLEAR_MUTATION_KEY,
		onSuccess: () => {
			queryClient.setQueryData(settingsQueryKey, structuredClone(DEFAULT_SETTINGS));
			onCleared();
		},
	});
	const error = mutation.error instanceof Error ? mutation.error.message : undefined;
	const clearedMessage = mutation.isSuccess ? 'Saved settings cleared' : null;

	async function clearSettings(close: () => void) {
		if (isOtherMutationPending) return;

		mutation.reset();
		try {
			await mutation.mutateAsync();
			close();
		} catch {
			// Keep the confirmation open so the same action can be retried.
		}
	}

	function changeOpen(next: boolean) {
		setIsOpen(next);
		if (next) {
			mutation.reset();
		}
	}

	return (
		<>
			<SettingsSection title="Browser data">
				<SettingsRow
					hint="Remove your profile and preferences from this browser."
					label="Saved settings"
				>
					<DialogTrigger isOpen={isOpen} onOpenChange={changeOpen}>
						<Button isDisabled={isOtherMutationPending} tone="danger">
							Clear saved settings
						</Button>
						<AlertDialog
							confirmAction={({ close }) => clearSettings(close)}
							confirmLabel="Clear settings"
							description="Your profile and preferences will be removed from this browser. This cannot be undone."
							title="Clear saved settings?"
						>
							{/* Always mounted so assistive technology announces the message when it appears.
								Hidden while empty, so it adds no gap. */}
							<Text
								color={error ? 'danger' : 'secondary'}
								elementType="p"
								isVisuallyHidden={!error && !isOtherMutationPending}
								role={error ? 'alert' : 'status'}
							>
								{error ?? (isOtherMutationPending ? 'Saving…' : null)}
							</Text>
						</AlertDialog>
					</DialogTrigger>
				</SettingsRow>
			</SettingsSection>
			<SettingsStatus tone={mutation.isSuccess ? 'success' : undefined}>
				{isOtherMutationPending ? 'Saving…' : clearedMessage}
			</SettingsStatus>
		</>
	);
}
