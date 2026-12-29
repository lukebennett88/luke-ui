import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { vars } from '@luke-ui/react/theme';
import { afterEach, describe, expect, test } from 'vite-plus/test';
import { page } from 'vite-plus/test/context';
import { breakpoints } from '../../theme/breakpoints.js';
import { SEMANTIC_ROLES } from '../../theme/contrast-policy.js';
import { INTERACTION_STATE_LAYER_PROPERTY } from '../styles/interaction-state-layer.js';
import { render, visualAppearances } from '../test-utils/render.js';
import {
	pairedColors,
	resolvedColor,
	setInteractionState,
	settledSurfaceColors,
} from '../test-utils/surface-colors.js';
import { captureVisualAppearance } from '../test-utils/visual.js';

afterEach(async () => {
	await page.viewport(1024, 800);
});

describe('responsive values', () => {
	// Both directions, because a wider breakpoint's rule must follow every narrower one whichever
	// value comes first in the scale. Two breakpoints match at the widest size, not only `initial`.
	for (const [narrow, wide] of [
		['none', 'solid'],
		['solid', 'none'],
	] as const) {
		test(`overrides ${narrow} with ${wide} at the wider breakpoint`, async () => {
			const { locator } = render(
				<Box borderStyle={{ initial: wide, bp640: narrow, bp1024: wide }} data-testid="box" />,
			);
			const box = locator.getByTestId('box').element();

			await page.viewport(breakpoints.bp640 - 1, 800);
			await expect.poll(() => getComputedStyle(box).borderTopStyle).toBe(wide);
			await page.viewport(breakpoints.bp1024 - 1, 800);
			await expect.poll(() => getComputedStyle(box).borderTopStyle).toBe(narrow);
			await page.viewport(breakpoints.bp1024, 800);
			await expect.poll(() => getComputedStyle(box).borderTopStyle).toBe(wide);
		});
	}

	// A background sets several declarations through one class per foreground context, so it needs its
	// own check. A nested low Button reads the whole context: fill, foregrounds, and state layers.
	const stateLayers = {
		'accent.subtle': vars.interaction.tint,
		'danger.solid': vars.color.background.danger.solid,
	};
	for (const [narrow, wide] of [
		['accent.subtle', 'danger.solid'],
		['danger.solid', 'accent.subtle'],
	] as const) {
		test(`overrides ${narrow} with ${wide} at the wider breakpoint`, async () => {
			const { locator } = render(
				<>
					<Box backgroundColor={{ initial: wide, bp640: narrow, bp1024: wide }} data-testid="box">
						<Button prominence="low">Cancel</Button>
					</Box>
					<Box backgroundColor={narrow} data-testid="narrow" />
					<Box backgroundColor={wide} data-testid="wide" />
				</>,
			);
			const surface = (testId: string) => {
				const { backgroundColor, color } = getComputedStyle(locator.getByTestId(testId).element());
				return { backgroundColor, color };
			};
			expect(surface('narrow')).not.toEqual(surface('wide'));
			const button = locator.getByRole('button', { name: 'Cancel' }).element();
			const layer = (state: 'hover' | 'pressed') => {
				setInteractionState(button, state);
				settledSurfaceColors(button);
				return getComputedStyle(button).getPropertyValue(INTERACTION_STATE_LAYER_PROPERTY);
			};
			const expectButtonOn = (background: typeof narrow | typeof wide) => {
				const { hover, pressed } = stateLayers[background];
				expect({ hover: layer('hover'), pressed: layer('pressed') }).toEqual({
					hover: resolvedColor(hover, button),
					pressed: resolvedColor(pressed, button),
				});
				setInteractionState(button, 'rest');
				expect(settledSurfaceColors(button)).toEqual(pairedColors(button, background));
			};

			await page.viewport(breakpoints.bp640 - 1, 800);
			await expect.poll(() => surface('box')).toEqual(surface('wide'));
			expectButtonOn(wide);
			await page.viewport(breakpoints.bp1024 - 1, 800);
			await expect.poll(() => surface('box')).toEqual(surface('narrow'));
			expectButtonOn(narrow);
			await page.viewport(breakpoints.bp1024, 800);
			await expect.poll(() => surface('box')).toEqual(surface('wide'));
			expectButtonOn(wide);
		});
	}

	// The type rejects the empty string, but untyped callers can still pass it.
	for (const empty of [null, undefined, ''] as Array<null | undefined>) {
		test(`treats ${JSON.stringify(empty)} at a breakpoint as omitted`, async () => {
			await page.viewport(breakpoints.bp768, 800);
			// The ancestor sets the same breakpoint, so its inherited variable must not apply.
			const { locator } = render(
				<Box
					backgroundColor={{ initial: 'surface.base', bp768: 'danger.solid' }}
					padding={{ initial: 'space.4', bp768: 'space.32' }}
				>
					<Box
						backgroundColor={{ initial: 'accent.solid', bp768: empty }}
						data-testid="box"
						padding={{ initial: 'space.16', bp768: empty }}
					/>
					<Box backgroundColor="accent.solid" data-testid="expected" />
				</Box>,
			);
			const style = getComputedStyle(locator.getByTestId('box').element());

			expect(style.paddingTop).toBe('16px');
			expect(style.backgroundColor).toBe(
				getComputedStyle(locator.getByTestId('expected').element()).backgroundColor,
			);
		});
	}
});

describe('shorthand and longhand', () => {
	test('gives the narrowest property priority, whatever the prop order', () => {
		const { locator } = render(
			<Box
				columnGap="space.4"
				data-testid="box"
				gap="space.8"
				paddingInlineStart="space.4"
				paddingInline="space.8"
				padding="space.16"
			/>,
		);
		const style = getComputedStyle(locator.getByTestId('box').element());

		expect(style.columnGap).toBe('4px');
		expect(style.rowGap).toBe('8px');
		expect(style.paddingInlineStart).toBe('4px');
		expect(style.paddingInlineEnd).toBe('8px');
		expect(style.paddingBlockStart).toBe('16px');
	});

	test('replaces a longhand with a shorthand from a wider breakpoint', async () => {
		const { locator } = render(
			<Box
				data-testid="box"
				padding={{ initial: 'space.8', bp768: 'space.24' }}
				paddingInline="space.4"
			/>,
		);
		const box = locator.getByTestId('box').element();

		await page.viewport(breakpoints.bp768 - 1, 800);
		await expect.poll(() => getComputedStyle(box).padding).toBe('8px 4px');
		await page.viewport(breakpoints.bp768, 800);
		await expect.poll(() => getComputedStyle(box).padding).toBe('24px');
	});

	test('keeps a border side width over the shorthand from a wider breakpoint', async () => {
		await page.viewport(breakpoints.bp768, 800);
		const { locator } = render(
			<Box
				borderBlockStartWidth="none"
				borderStyle="solid"
				borderWidth={{ initial: 'thin', bp768: 'thick' }}
				data-testid="box"
			/>,
		);
		const style = getComputedStyle(locator.getByTestId('box').element());

		expect(style.borderBlockStartWidth).toBe('0px');
		expect(style.borderBlockEndWidth).toBe('2px');
	});
});

const RESTING_BACKGROUNDS = [
	...(['base', 'subdued', 'raised'] as const).map((surface) => `surface.${surface}` as const),
	...SEMANTIC_ROLES.flatMap((role) => [`${role}.subtle`, `${role}.solid`] as const),
];

test('backgrounds', { tags: ['visual'] }, async () => {
	for (const appearance of visualAppearances) {
		const { locator: scene } = render(
			<Box display="flex" flexWrap="wrap" gap="space.8" padding="space.16">
				{RESTING_BACKGROUNDS.map((background) => (
					<Box
						backgroundColor={background}
						borderRadius="detail"
						key={background}
						padding="space.8"
					>
						{background}
					</Box>
				))}
			</Box>,
			{ appearance },
		);
		await captureVisualAppearance(scene, 'box/backgrounds', appearance);
	}
});
