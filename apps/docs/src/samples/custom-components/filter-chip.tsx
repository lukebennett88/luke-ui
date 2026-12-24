import { Icon } from '@luke-ui/react/icon';
import { cx } from '@luke-ui/react/utils';
import type { ReactNode } from 'react';
import { ToggleButton } from 'react-aria-components/ToggleButton';
import type { ToggleButtonProps } from 'react-aria-components/ToggleButton';
import * as styles from './filter-chip.css';

interface FilterChipProps extends Omit<ToggleButtonProps, 'children' | 'className'> {
	children: ReactNode;
}

export function FilterChip({ children, ...props }: FilterChipProps) {
	return (
		<ToggleButton
			{...props}
			className={({ isHovered, isPressed, isSelected }) => {
				const fill = isSelected ? styles.selected : styles.unselected;
				// A pressed chip is usually hovered too, so check `isPressed` first.
				if (isPressed) return cx(styles.chip, fill.pressed);
				return cx(styles.chip, isHovered ? fill.hover : fill.rest);
			}}
		>
			{({ isSelected }) => (
				<>
					<Icon name={isSelected ? 'check' : 'add'} size="xsmall" />
					<span>{children}</span>
				</>
			)}
		</ToggleButton>
	);
}
