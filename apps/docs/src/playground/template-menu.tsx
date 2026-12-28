import { Button } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { cx } from '@luke-ui/react/utils';
import type { Ref } from 'react';
import { Menu, MenuItem, MenuTrigger } from 'react-aria-components/Menu';
import { Popover } from 'react-aria-components/Popover';
import { Separator } from 'react-aria-components/Separator';
import * as menuStyles from '../components/action-menu.css.js';
import * as styles from './template-menu.css.js';
import { scratchStarter, templates } from './templates.js';
import type { PlaygroundTemplate } from './templates.js';

type TemplateMenuProps = {
	isDisabled: boolean;
	onLoad: (template: PlaygroundTemplate) => void;
	triggerRef: Ref<HTMLButtonElement>;
};

/** Menu of starting points for the editor. */
export function TemplateMenu({ isDisabled, onLoad, triggerRef }: TemplateMenuProps) {
	const renderItem = (template: PlaygroundTemplate) => (
		<MenuItem
			className={cx(menuStyles.item, styles.item)}
			id={template.name}
			key={template.name}
			onAction={() => onLoad(template)}
		>
			{template.name}
		</MenuItem>
	);

	return (
		<MenuTrigger>
			<Button
				endContent={<Icon name="chevronDown" />}
				isDisabled={isDisabled}
				ref={triggerRef}
				size="small"
			>
				Templates
			</Button>
			<Popover className={cx(menuStyles.popover, styles.popover)} placement="bottom start">
				<Menu aria-label="Templates" className={menuStyles.menu}>
					{templates.map(renderItem)}
					<Separator className={styles.separator} />
					{renderItem(scratchStarter)}
				</Menu>
			</Popover>
		</MenuTrigger>
	);
}
