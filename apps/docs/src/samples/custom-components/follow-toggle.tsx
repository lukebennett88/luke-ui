import { buttonRecipe } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import type { ReactNode } from 'react';
import { ToggleButton } from 'react-aria-components/ToggleButton';
import type { ToggleButtonProps } from 'react-aria-components/ToggleButton';

interface FollowToggleProps extends Omit<ToggleButtonProps, 'children' | 'className'> {
	children: ReactNode;
}

export function FollowToggle({ children, ...props }: FollowToggleProps) {
	return (
		<ToggleButton
			{...props}
			className={({ isSelected }) => buttonRecipe({ prominence: isSelected ? 'high' : 'standard' })}
		>
			{({ isSelected }) => (
				<>
					<Icon name={isSelected ? 'check' : 'add'} />
					<span>{children}</span>
				</>
			)}
		</ToggleButton>
	);
}
