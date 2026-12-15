import type { CustomIconProps } from '@luke-ui/react/icon';
import { cx } from '@luke-ui/react/utils';
import { useSyncExternalStore } from 'react';
import type { ComponentProps, ComponentType, PropsWithChildren } from 'react';
import { MonitorIcon, MoonIcon, SunIcon } from '../components/docs-icons.js';
import { SegmentedChoice } from './segmented-choice.js';
import * as styles from './theme-controls.css.js';
import type { ColorModePreference, ThemeIdentity } from './theme-prefs-shared.js';
import {
	getServerThemePrefsSnapshot,
	getThemePrefsSnapshot,
	subscribeToThemePrefs,
	writeThemePrefs,
} from './theme-prefs.js';

/**
 * The column that holds docs content. `<html>` carries the identity class, and `data-color-mode` for
 * an explicit colour mode, set by the head script before paint.
 */
export function DocsThemeRoot({ children }: PropsWithChildren) {
	return <div className={styles.root}>{children}</div>;
}

/**
 * The theme and the colour mode, each a labelled choice. Choosing applies to the whole site at
 * once, and the choice is remembered on this device.
 */
export function ThemeControls({
	className,
	layout = 'stacked',
	style,
	...props
}: ComponentProps<'div'> & {
	/** `inline` puts the two choices side by side where there is room. The popover stacks them. */
	layout?: 'inline' | 'stacked';
}) {
	const { colorModePreference, setColorModePreference, setThemeIdentity, themeIdentity } =
		useDocsTheme();
	const isHydrated = useIsHydrated();

	return (
		<div
			{...props}
			className={cx(styles.controls, layout === 'inline' && styles.controlsInline, className)}
			// Static HTML renders the default selection, so stay hidden until the stored one is known.
			style={isHydrated ? style : { ...style, visibility: 'hidden' }}
		>
			<SegmentedChoice
				label="Theme"
				onChange={setThemeIdentity}
				options={THEME_IDENTITIES}
				value={themeIdentity}
			/>
			<SegmentedChoice
				label="Colour mode"
				onChange={setColorModePreference}
				options={COLOR_MODES}
				value={colorModePreference}
			/>
		</div>
	);
}

/** Reads the docs theme prefs from `localStorage` and follows changes from any tab. */
export function useDocsTheme() {
	const prefs = useSyncExternalStore(
		subscribeToThemePrefs,
		getThemePrefsSnapshot,
		getServerThemePrefsSnapshot,
	);
	return {
		...prefs,
		setColorModePreference: persistColorModePreference,
		setThemeIdentity: persistThemeIdentity,
	};
}

/** The name a theme goes by in the controls and in the trigger's accessible name. */
export const THEME_IDENTITY_LABELS = {
	paper: 'Paper',
	tactile: 'Tactile',
} as const satisfies Record<ThemeIdentity, string>;

const THEME_IDENTITIES = [
	{ label: THEME_IDENTITY_LABELS.tactile, value: 'tactile' },
	{ label: THEME_IDENTITY_LABELS.paper, value: 'paper' },
] as const satisfies ReadonlyArray<{ label: string; value: ThemeIdentity }>;

const COLOR_MODES = [
	{ icon: SunIcon, label: 'Light', value: 'light' },
	{ icon: MoonIcon, label: 'Dark', value: 'dark' },
	{ icon: MonitorIcon, label: 'System', value: 'system' },
] as const satisfies ReadonlyArray<{
	icon: ComponentType<CustomIconProps>;
	label: string;
	value: ColorModePreference;
}>;

function persistThemeIdentity(themeIdentity: ThemeIdentity) {
	writeThemePrefs({ themeIdentity });
}

function persistColorModePreference(colorModePreference: ColorModePreference) {
	writeThemePrefs({ colorModePreference });
}

/** `false` in the static render and `true` once the page has hydrated. */
export function useIsHydrated() {
	return useSyncExternalStore(subscribeToNothing, getHydratedSnapshot, getServerHydratedSnapshot);
}

function subscribeToNothing() {
	return () => {};
}

function getHydratedSnapshot() {
	return true;
}

function getServerHydratedSnapshot() {
	return false;
}
