import { Box } from '@luke-ui/react/box';
import { IconButton } from '@luke-ui/react/icon-button';
import { Dialog, DialogTrigger } from 'react-aria-components/Dialog';
import { Popover } from 'react-aria-components/Popover';
import { MoonIcon, SunIcon } from '../components/docs-icons.js';
import * as styles from './appearance-popover.css.js';
import {
	THEME_IDENTITY_LABELS,
	ThemeControls,
	useDocsTheme,
	useIsHydrated,
} from './theme-controls.js';

export function AppearancePopover({ className }: { className?: string }) {
	const { resolvedColorMode, themeIdentity } = useDocsTheme();
	const isHydrated = useIsHydrated();
	// The static render cannot know the stored prefs, so its name stays generic until hydration.
	const label = isHydrated
		? `Appearance: ${THEME_IDENTITY_LABELS[themeIdentity]}, ${resolvedColorMode} mode`
		: 'Appearance';

	return (
		<DialogTrigger>
			<IconButton
				aria-label={label}
				className={className}
				icon={
					<span className={styles.modeIcons}>
						<SunIcon className={styles.sunIcon} />
						<MoonIcon className={styles.moonIcon} />
					</span>
				}
				prominence="low"
				size="medium"
			/>
			<Popover className={styles.popover} placement="bottom end">
				<Dialog aria-label="Appearance" className={styles.dialog}>
					{/* The Box sets the raised surface the segments paint against. */}
					<Box backgroundColor="surface.raised" borderRadius="surface" padding="space.16">
						<ThemeControls />
					</Box>
				</Dialog>
			</Popover>
		</DialogTrigger>
	);
}
