import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { IconButton } from '@luke-ui/react/icon-button';
import { cx } from '@luke-ui/react/utils';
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

/**
 * The header's appearance control: a button that shows the current theme and colour mode and opens
 * a popover to change either. Both mode glyphs are in the markup, so CSS can pick one before
 * hydration.
 */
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
				className={cx(styles.trigger, className)}
				icon={
					<Cluster elementType="span" flexWrap="nowrap" gap="space.4">
						<span className={styles.swatch} />
						<span className={styles.modeIcons}>
							<SunIcon className={styles.sunIcon} size="xsmall" />
							<MoonIcon className={styles.moonIcon} size="xsmall" />
						</span>
					</Cluster>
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
