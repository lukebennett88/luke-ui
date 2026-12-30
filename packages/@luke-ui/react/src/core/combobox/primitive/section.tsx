import type { JSX, ReactNode } from 'react';
import { ListBoxSection as RacListBoxSection } from 'react-aria-components/ComboBox';
import type { ListBoxSectionProps as RacListBoxSectionProps } from 'react-aria-components/ComboBox';
import { Header as RacHeader } from 'react-aria-components/Header';
import { cx } from '../../../shared/utils/utils.js';
import type { DistributiveOmit } from '../../types/distributive-omit.js';
import type { Prettify } from '../../types/prettify.js';
import { comboboxSectionScopeClassName } from './section-scope.css.js';
import { comboboxRecipe } from './styles.css.js';

type _ComboboxSectionOmit<T extends object> = DistributiveOmit<
	RacListBoxSectionProps<T>,
	'className' | 'render'
>;

interface _ComboboxSectionProps<T extends object> extends _ComboboxSectionOmit<T> {
	className?: RacListBoxSectionProps<T>['className'];
	/** Heading above the options. Renders only when `children` is not a function. */
	title?: ReactNode;
}

export type ComboboxSectionProps<T extends object> = Prettify<_ComboboxSectionProps<T>>;

export function ComboboxSection<T extends object>(props: ComboboxSectionProps<T>): JSX.Element {
	const { children, className, title, ...sectionProps } = props;

	const sectionClassName = cx(
		comboboxSectionScopeClassName,
		comboboxRecipe().section({ className }),
	);

	if (typeof children === 'function') {
		return (
			<RacListBoxSection {...sectionProps} className={sectionClassName}>
				{children}
			</RacListBoxSection>
		);
	}

	return (
		<RacListBoxSection {...sectionProps} className={sectionClassName}>
			{title != null ? (
				<RacHeader className={comboboxRecipe().sectionHeading()}>{title}</RacHeader>
			) : null}
			{children}
		</RacListBoxSection>
	);
}
