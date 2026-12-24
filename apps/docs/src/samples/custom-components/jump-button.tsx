import { Icon } from '@luke-ui/react/icon';
import { cx } from '@luke-ui/react/utils';
import type { ReactNode } from 'react';
import { Button } from 'react-aria-components/Button';
import type { ButtonProps } from 'react-aria-components/Button';
import * as styles from './jump-button.css';

interface JumpButtonProps extends Omit<ButtonProps, 'children' | 'className'> {
	children: ReactNode;
}

export function JumpButton({ children, ...props }: JumpButtonProps) {
	return (
		<Button
			{...props}
			className={({ isHovered, isPressed }) =>
				cx(styles.button, isHovered && styles.hovered, isPressed && styles.pressed)
			}
		>
			<Icon name="arrowDown" size="xsmall" />
			<span>{children}</span>
		</Button>
	);
}
