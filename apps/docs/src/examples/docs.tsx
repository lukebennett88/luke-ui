import { Box } from '@luke-ui/react/box';
import type { BoxProps } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { Children, createContext, useContext } from 'react';
import type { PropsWithChildren } from 'react';

const ComparisonAlignContext = createContext<'center' | 'start'>('center');

type ComparisonProps = PropsWithChildren<{
	/**
	 * The alignment of each specimen and its caption.
	 * @default 'center'
	 */
	align?: 'center' | 'start';
	/**
	 * Lay variants out in a wrapping row, or stack them in a column.
	 * @default 'horizontal'
	 */
	direction?: 'horizontal' | 'vertical';
}>;

type ComparisonItemProps = PropsWithChildren<{
	label: string;
}>;

/** Variants side by side in a wrapping row, each with a caption beneath it. */
export function Comparison({
	align = 'center',
	children,
	direction = 'horizontal',
}: ComparisonProps) {
	return (
		<ComparisonAlignContext.Provider value={align}>
			{direction === 'vertical' ? (
				<Stack gap="space.32">{children}</Stack>
			) : (
				<Cluster alignItems="start" gap="space.32">
					{children}
				</Cluster>
			)}
		</ComparisonAlignContext.Provider>
	);
}

export function ComparisonItem({ children, label }: ComparisonItemProps) {
	const align = useContext(ComparisonAlignContext);

	return (
		<Stack alignItems={align === 'center' ? 'center' : 'stretch'} gap="space.12">
			{children}
			<Text color="secondary" textAlign={align} typography="label">
				{label}
			</Text>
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

const tableCellStyle = { paddingBlock: '1.25rem', paddingInline: '1rem' } as const;

/**
 * A reference matrix: each row a tone, each column a prominence, each cell a specimen. Scrolls
 * inline when a narrow stage cannot fit the columns. Rows are `ComparisonRow` children.
 */
export function ComparisonTable({ children, columns, corner }: ComparisonTableProps) {
	return (
		<Box overflow="auto">
			<table
				style={{
					borderCollapse: 'collapse',
					inlineSize: '100%',
					minInlineSize: '32rem',
					// Fixed columns keep every matrix on a page aligned with the others.
					tableLayout: 'fixed',
				}}
			>
				<colgroup>
					<col style={{ inlineSize: '7rem' }} />
				</colgroup>
				<thead>
					<tr>
						<th scope="col" style={{ ...tableCellStyle, textAlign: 'start' }}>
							<Text color="secondary" typography="label">
								{corner}
							</Text>
						</th>
						{columns.map((column) => (
							<th key={column} scope="col" style={{ ...tableCellStyle, textAlign: 'center' }}>
								<Text color="secondary" typography="label">
									{column}
								</Text>
							</th>
						))}
					</tr>
				</thead>
				<tbody>{children}</tbody>
			</table>
		</Box>
	);
}

/** One row of a `ComparisonTable`. Each child fills a column in order. Pass `null` for a gap. */
export function ComparisonRow({ children, label }: ComparisonRowProps) {
	return (
		<tr style={rowRuleStyle}>
			<th scope="row" style={{ ...tableCellStyle, textAlign: 'start' }}>
				<Text color="secondary" typography="label">
					{label}
				</Text>
			</th>
			{Children.map(children, (cell) => (
				<td style={{ ...tableCellStyle, textAlign: 'center' }}>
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
