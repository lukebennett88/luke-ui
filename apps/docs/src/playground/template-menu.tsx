import { Button } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useState } from 'react';
import { Menu, MenuItem, MenuTrigger } from 'react-aria-components/Menu';
import { Popover } from 'react-aria-components/Popover';
import * as menuStyles from '../components/action-menu.css.js';
import filterForm from './templates/filter-form.tsx?raw';
import settingsForm from './templates/settings-form.tsx?raw';
import signInForm from './templates/sign-in-form.tsx?raw';
import themedSettingsPanel from './templates/themed-settings-panel.tsx?raw';

const TEMPLATES = [
	{ name: 'Sign-in form', source: signInForm },
	{ name: 'Settings form', source: settingsForm },
	{ name: 'Filter form', source: filterForm },
	{ name: 'Themed settings panel', source: themedSettingsPanel },
];

type TemplateMenuProps = {
	/** Called with the source of the chosen template. */
	onLoad: (source: string) => void;
};

/** Menu of starting points for the editor. */
export function TemplateMenu({ onLoad }: TemplateMenuProps) {
	const [loadedName, setLoadedName] = useState<string | null>(null);

	return (
		<>
			<MenuTrigger>
				<Button endContent={<Icon name="chevronDown" />} size="small">
					Templates
				</Button>
				<Popover className={menuStyles.popover} placement="bottom start">
					<Menu aria-label="Templates" className={menuStyles.menu}>
						{TEMPLATES.map(({ name, source }) => (
							<MenuItem
								className={menuStyles.item}
								id={name}
								key={name}
								onAction={() => {
									onLoad(source);
									setLoadedName(name);
								}}
							>
								{name}
							</MenuItem>
						))}
					</Menu>
				</Popover>
			</MenuTrigger>
			{/* Focus returns to the trigger, so this announces what changed in the editor. */}
			<VisuallyHidden role="status">{loadedName ? `${loadedName} loaded` : null}</VisuallyHidden>
		</>
	);
}
