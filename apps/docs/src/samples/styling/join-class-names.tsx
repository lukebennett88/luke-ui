import { cx } from '@luke-ui/react/utils';
import type { ComponentProps } from 'react';

interface PanelProps extends ComponentProps<'section'> {
	isSelected?: boolean;
}

export function Panel({ className, isSelected, ...props }: PanelProps) {
	return <section {...props} className={cx('panel', isSelected && 'panel-selected', className)} />;
}
