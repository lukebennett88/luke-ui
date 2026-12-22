import { Bleed } from '@luke-ui/react/bleed';
import { Box } from '@luke-ui/react/box';
import { Container } from '@luke-ui/react/container';
import { Grid, GridItem } from '@luke-ui/react/grid';
import { Stack } from '@luke-ui/react/stack';
import { vars } from '@luke-ui/react/theme';
import { afterEach, expect, test } from 'vite-plus/test';
import { page } from 'vite-plus/test/context';
import { breakpoints } from '../../theme/breakpoints.js';
import { expectNoAxeViolations } from '../test-utils/axe.js';
import { render, visualAppearances } from '../test-utils/render.js';
import { captureVisualAppearance } from '../test-utils/visual.js';

afterEach(async () => {
	await page.viewport(1024, 800);
});

test('Grid ignores unknown breakpoint keys', () => {
	const columns = { initial: 2, constructor: 3 };
	const { locator } = render(
		<>
			<Grid columns={columns} data-testid="with-extra" />
			<Grid columns={2} data-testid="valid" />
		</>,
	);
	const extra = locator.getByTestId('with-extra').element();
	const valid = locator.getByTestId('valid').element();

	expect(extra.className).toBe(valid.className);
	expect(extra.getAttribute('style')).toBe(valid.getAttribute('style'));
	expect(getComputedStyle(extra).gridTemplateColumns.split(' ')).toHaveLength(2);
});

test('a composed Grid layout has no axe violations', async () => {
	const { container } = render(
		<Grid columns={2}>
			<GridItem column="span 2">
				<Box padding="space.16">
					<Bleed inline="space.16">Visible content</Bleed>
				</Box>
			</GridItem>
		</Grid>,
	);

	await expectNoAxeViolations(container);
});

test('GridItem placement follows the nearest container, not the viewport', async () => {
	const column = { initial: 'span 1', bp768: 'span 3' } as const;
	const { locator } = render(
		<>
			<Grid columns={4}>
				<GridItem column={column} data-testid="wide" />
			</Grid>
			<Container maxInlineSize="container.448">
				<Grid columns={4}>
					<GridItem column={column} data-testid="nested" />
				</Grid>
			</Container>
		</>,
	);
	const wide = locator.getByTestId('wide').element();
	const nested = locator.getByTestId('nested').element();

	await page.viewport(breakpoints.bp768, 800);
	await expect.poll(() => getComputedStyle(wide).gridColumnStart).toBe('span 3');
	expect(getComputedStyle(nested).gridColumnStart).toBe('span 1');

	await page.viewport(breakpoints.bp768 - 1, 800);
	await expect.poll(() => getComputedStyle(wide).gridColumnStart).toBe('span 1');
	expect(getComputedStyle(nested).gridColumnStart).toBe('span 1');
});

test('GridItem moves between responsive named areas', async () => {
	await page.viewport(breakpoints.bp640, 800);
	const { locator } = render(
		<Grid
			areas={{ initial: ['a', 'b'], bp768: ['a b'] }}
			columns={{ initial: 1, bp768: 2 }}
			gap="space.8"
		>
			<GridItem
				area={{ initial: 'a', bp768: 'b' }}
				data-testid="first"
				style={{ blockSize: '1rem' }}
			/>
			<GridItem
				area={{ initial: 'b', bp768: 'a' }}
				data-testid="second"
				style={{ blockSize: '1rem' }}
			/>
		</Grid>,
	);
	const first = locator.getByTestId('first').element();
	const second = locator.getByTestId('second').element();

	await expect.poll(() => getComputedStyle(first).gridRowStart).toBe('a');
	expect(first.getBoundingClientRect().bottom).toBeLessThan(second.getBoundingClientRect().top);

	await page.viewport(breakpoints.bp768, 800);
	await expect.poll(() => getComputedStyle(first).gridRowStart).toBe('b');
	expect(first.getBoundingClientRect().top).toBe(second.getBoundingClientRect().top);
	expect(first.getBoundingClientRect().left).toBeGreaterThan(second.getBoundingClientRect().right);
});

test('GridItem occupies the lines and spans it names', () => {
	const { locator } = render(
		<Grid columns={4} data-testid="grid" gap="space.8" rows="repeat(5, 2rem)">
			<GridItem column="2 / 4" data-testid="lines" row="2 / 3" />
			<GridItem column="1 / -1" data-testid="full" row="3" />
			<GridItem column="span 2" data-testid="span" row="span 2" />
		</Grid>,
	);
	const grid = locator.getByTestId('grid').element().getBoundingClientRect();
	const lines = locator.getByTestId('lines').element().getBoundingClientRect();
	const full = locator.getByTestId('full').element().getBoundingClientRect();
	const span = locator.getByTestId('span').element().getBoundingClientRect();
	const track = (grid.width - 3 * 8) / 4;

	expect(lines.left - grid.left).toBeCloseTo(track + 8, 0);
	expect(lines.width).toBeCloseTo(track * 2 + 8, 0);
	expect(lines.top - grid.top).toBeCloseTo(32 + 8, 0);
	expect(lines.height).toBeCloseTo(32, 0);
	expect(full.width).toBeCloseTo(grid.width, 0);
	expect(full.top - grid.top).toBeCloseTo(2 * (32 + 8), 0);
	expect(span.width).toBeCloseTo(track * 2 + 8, 0);
	expect(span.height).toBeCloseTo(32 * 2 + 8, 0);
});

test('GridItem column and row override the lines its area sets', () => {
	const { locator } = render(
		<Grid columns={4} rows="2rem 2rem 2rem">
			<GridItem area="1 / 1 / 2 / 2" column="3 / 5" data-testid="item" />
		</Grid>,
	);
	const style = getComputedStyle(locator.getByTestId('item').element());

	expect(style.gridColumn).toBe('3 / 5');
	expect(style.gridRow).toBe('1 / 2');
});

test('GridItem places a Box root without a wrapper', () => {
	const { locator } = render(
		<Grid columns={3} data-testid="grid">
			<GridItem
				className="consumer-class"
				column="span 2"
				renderRoot={(domProps) => (
					<Box {...domProps} aria-label="Summary" elementType="section" padding="space.16" />
				)}
				style={{ opacity: 0.5 }}
			>
				Content
			</GridItem>
		</Grid>,
	);
	const grid = locator.getByTestId('grid').element();
	const item = locator.getByRole('region', { name: 'Summary' }).element();
	const style = getComputedStyle(item);

	expect([...grid.children]).toEqual([item]);
	expect(item.textContent).toBe('Content');
	expect(item.classList).toContain('consumer-class');
	expect(style.gridColumnStart).toBe('span 2');
	expect(style.paddingTop).toBe('16px');
	expect(style.opacity).toBe('0.5');
});

test('GridItem places a Stack root without a wrapper', () => {
	const { locator } = render(
		<Grid columns={3} data-testid="grid">
			<GridItem
				className="consumer-class"
				column="span 2"
				renderRoot={(domProps) => (
					<Stack {...domProps} aria-label="Pair" elementType="section" gap="space.12" />
				)}
				style={{ opacity: 0.5 }}
			>
				<span>First</span>
				<span>Second</span>
			</GridItem>
		</Grid>,
	);
	const grid = locator.getByTestId('grid').element();
	const item = locator.getByRole('region', { name: 'Pair' }).element();
	const style = getComputedStyle(item);

	expect([...grid.children]).toEqual([item]);
	expect(item.children).toHaveLength(2);
	expect(item.classList).toContain('consumer-class');
	expect(style.gridColumnStart).toBe('span 2');
	expect(style.flexDirection).toBe('column');
	expect(style.rowGap).toBe('12px');
	expect(style.opacity).toBe('0.5');
});

const itemStyle = {
	backgroundColor: vars.color.background.surface.base,
	borderRadius: vars.radius.detail,
	color: vars.color.foreground.primary,
	paddingBlock: vars.space['8'],
	paddingInline: vars.space['12'],
} as const;

const sceneStyle = {
	backgroundColor: vars.color.background.surface.subdued,
	borderRadius: vars.radius.surface,
	color: vars.color.foreground.primary,
	padding: vars.space['16'],
} as const;

test('kitchen sink', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator: scene } = render(
			<div style={{ display: 'flex', flexDirection: 'column', gap: vars.space['16'] }}>
				<Grid columns={4} gap="space.8" style={{ ...sceneStyle, inlineSize: '36rem' }}>
					<GridItem column="span 2" style={itemStyle}>
						Wide
					</GridItem>
					<span style={itemStyle}>A</span>
					<span style={itemStyle}>B</span>
					<span style={itemStyle}>C</span>
					<span style={itemStyle}>D</span>
					<GridItem column="span 2" style={itemStyle}>
						Wide again
					</GridItem>
				</Grid>
				<Grid
					columns="repeat(auto-fit, minmax(min(10rem, 100%), 1fr))"
					gap="space.8"
					style={{ ...sceneStyle, inlineSize: '36rem' }}
				>
					<span style={itemStyle}>Auto one</span>
					<span style={itemStyle}>Auto two</span>
					<span style={itemStyle}>Auto three</span>
					<span style={itemStyle}>Auto four</span>
				</Grid>
				<Grid
					areas={['a a b', 'c d b']}
					columns="1fr 1fr 8rem"
					gap="space.8"
					rows="auto 4rem"
					style={{ ...sceneStyle, inlineSize: '36rem' }}
				>
					<GridItem area="a" style={itemStyle}>
						Area A
					</GridItem>
					<GridItem area="b" style={itemStyle}>
						Area B
					</GridItem>
					<GridItem area="c" style={itemStyle}>
						Area C
					</GridItem>
					<GridItem area="d" style={itemStyle}>
						Area D
					</GridItem>
				</Grid>
			</div>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'grid/kitchen-sink', appearance);
	}
});
