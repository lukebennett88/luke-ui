import { Box } from '@luke-ui/react/box';
import type { BoxProps } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { ScrollFade } from '@luke-ui/react/scroll-fade';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { Children, useId } from 'react';
import type { PropsWithChildren } from 'react';
import * as styles from './docs.css.js';

type ComparisonProps = PropsWithChildren<{
	/**
	 * Lay variants out in a wrapping row, or stack them in a column.
	 * @default 'horizontal'
	 */
	direction?: 'horizontal' | 'vertical';
}>;

type ComparisonItemProps = PropsWithChildren<{
	label: string;
}>;

/**
 * Variants side by side in a wrapping row, each with a caption above it. Items align to the start,
 * so every caption sits on one line whatever the specimens' heights. A narrow stage stacks them in
 * a column.
 */
export function Comparison({ children, direction = 'horizontal' }: ComparisonProps) {
	return direction === 'vertical' ? (
		<Stack gap="space.32">{children}</Stack>
	) : (
		<Cluster alignItems="start" className={styles.comparisonRow} gap="space.32">
			{children}
		</Cluster>
	);
}

/** A caption, quieter than its specimen, left-aligned to the specimen's start edge. */
export function ComparisonItem({ children, label }: ComparisonItemProps) {
	return (
		<Stack alignItems="start" gap="space.8">
			<Text color="secondary" typography="label">
				{label}
			</Text>
			{children}
		</Stack>
	);
}

type ComparisonTableProps = PropsWithChildren<{
	/** Column headings, such as one per prominence. */
	columns: ReadonlyArray<string>;
	/** Names the table's corner, such as the appearance the rows share. */
	corner: string;
}>;

type ComparisonRowProps = PropsWithChildren<{
	label: string;
}>;

const rowRuleStyle = {
	borderBlockStart: `${vars.borderWidth.thin} solid ${vars.color.border.decorative}`,
} as const;

const cellPadding = { paddingBlock: vars.space['24'], paddingInline: vars.space['16'] } as const;

/**
 * Headings never wrap or break, and size to their text. Body cells hold controls, so they keep one
 * line too. A cell that holds prose opts back in with `white-space: normal`.
 */
const headingCellStyle = {
	...cellPadding,
	inlineSize: '1%',
	textAlign: 'start',
	whiteSpace: 'nowrap',
} as const;

const columnHeadingStyle = {
	...headingCellStyle,
	inlineSize: 'auto',
	textAlign: 'center',
} as const;

const bodyCellStyle = { ...cellPadding, textAlign: 'center', whiteSpace: 'nowrap' } as const;

/**
 * A reference matrix: each row a tone, each column a prominence, each cell a specimen. Headings and
 * controls keep to one line, so a stage too narrow for the columns scrolls the table inline. The
 * corner names the table and its scroll region, and the end padding keeps the last cell clear of
 * the edge. Rows are `ComparisonRow` children.
 */
export function ComparisonTable({ children, columns, corner }: ComparisonTableProps) {
	const captionId = useId();

	return (
		<ScrollFade aria-labelledby={captionId} paddingInlineEnd="space.16">
			<table
				style={{
					borderCollapse: 'collapse',
					inlineSize: '100%',
				}}
			>
				<VisuallyHidden renderRoot={(domProps) => <caption {...domProps} id={captionId} />}>
					{corner}
				</VisuallyHidden>
				<thead>
					<tr>
						<th scope="col" style={headingCellStyle}>
							<Text color="secondary" typography="label">
								{corner}
							</Text>
						</th>
						{columns.map((column) => (
							<th key={column} scope="col" style={columnHeadingStyle}>
								<Text color="secondary" typography="label">
									{column}
								</Text>
							</th>
						))}
					</tr>
				</thead>
				<tbody>{children}</tbody>
			</table>
		</ScrollFade>
	);
}

/** One row of a `ComparisonTable`. Each child fills a column in order. Pass `null` for a gap. */
export function ComparisonRow({ children, label }: ComparisonRowProps) {
	return (
		<tr style={rowRuleStyle}>
			<th scope="row" style={headingCellStyle}>
				<Text color="secondary" typography="label">
					{label}
				</Text>
			</th>
			{Children.map(children, (cell) => (
				<td style={bodyCellStyle}>
					{cell ?? (
						<>
							<span aria-hidden>–</span>
							<VisuallyHidden>Not available</VisuallyHidden>
						</>
					)}
				</td>
			))}
		</tr>
	);
}

/** A bordered placeholder for layout examples, so each child's box is visible. */
export function ExampleItem(props: BoxProps) {
	return (
		<Box
			backgroundColor="surface.subdued"
			borderColor="decorative"
			borderRadius="detail"
			borderStyle="solid"
			borderWidth="thin"
			padding="space.12"
			{...props}
		/>
	);
}
