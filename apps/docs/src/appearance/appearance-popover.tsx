import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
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
 * The header's appearance control: a compact button that shows the current theme and colour mode,
 * and opens a popover to change either. The swatch paints with the active theme's own tokens, so it
 * looks like that theme, and both mode glyphs are in the markup so CSS picks one before hydration.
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
			<Button
				aria-label={label}
				className={cx(styles.trigger, className)}
				prominence="low"
				size="medium"
			>
				<span aria-hidden="true" className={styles.swatch} />
				<span aria-hidden="true" className={styles.modeIcons}>
					<SunIcon className={styles.sunIcon} size="xsmall" />
					<MoonIcon className={styles.moonIcon} size="xsmall" />
				</span>
			</Button>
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
