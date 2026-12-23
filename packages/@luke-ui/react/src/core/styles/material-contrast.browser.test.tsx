import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { vars } from '@luke-ui/react/theme';
import { assert, expect, test } from 'vite-plus/test';
import { SEMANTIC_ROLES } from '../../theme/contrast-policy.js';
import { render, visualAppearances } from '../test-utils/render.js';
import type { VisualAppearance } from '../test-utils/render.js';
import { lowestRenderedTextContrastAt } from '../test-utils/rendered-contrast.js';
import { setInteractionState, settledSurfaceColors } from '../test-utils/surface-colors.js';

// `defineTheme` checks token colours and does not see `controlFinish`. This suite measures `onSolid`
// text over the pixels each solid fill and its finish paint together.

/** Add a theme here, in both modes, to run the suite on it. See TESTING.md, Material contrast. */
const appearances: Array<VisualAppearance> = [
	...visualAppearances,
	{ mode: 'light', theme: 'layeredFinish' },
	{ mode: 'dark', theme: 'layeredFinish' },
];

/** A solid fill's states, and the `controlFinish` rung a solid control paints in each. */
const solidStates = [
	{ finish: 'resting', state: 'rest' },
	{ finish: 'raised', state: 'hover' },
	{ finish: 'recessed', state: 'pressed' },
] as const;

const specimens = SEMANTIC_ROLES.flatMap((role) => {
	return solidStates.map(({ finish, state }) => ({ finish, id: `${role} ${state}`, role, state }));
});

// A pressed low Button inside a solid paints the recessed finish twice. The real Button paints it,
// so the measurement follows the recipe.
const lowButtons = SEMANTIC_ROLES.map((role) => ({ id: `${role} pressed low Button`, role }));

/** Every specimen whose text falls below 4.5:1, with the pixel where its lowest ratio occurs. */
async function contrastFailures(appearance: VisualAppearance) {
	const { locator } = render(
		<div style={{ display: 'grid', gap: vars.space['8'], justifyItems: 'start' }}>
			{specimens.map(({ finish, id, role, state }) => (
				<div
					data-testid={id}
					key={id}
					style={{
						backgroundColor: vars.color.background[role].solid[state],
						backgroundImage: vars.controlFinish[finish],
						color: vars.color.foreground[role].onSolid,
						padding: `${vars.space['8']} ${vars.space['16']}`,
					}}
				>
					<span>Save changes</span>
				</div>
			))}
			{lowButtons.map(({ id, role }) => (
				<Box backgroundColor={`${role}.solid`} key={id} padding="space.8">
					<Button data-testid={id} prominence="low">
						Save changes
					</Button>
				</Box>
			))}
		</div>,
		{ appearance },
	);
	for (const { id } of lowButtons) {
		const button = locator.getByTestId(id).element();
		setInteractionState(button, 'pressed');
		settledSurfaceColors(button);
	}
	const failures: Array<{ message: string; relativeY: number }> = [];
	for (const { id } of [...specimens, ...lowButtons]) {
		const specimen = locator.getByTestId(id).element();
		assert(specimen instanceof HTMLElement);
		// oxlint-disable-next-line no-await-in-loop
		const { contrast, x, y } = await lowestRenderedTextContrastAt(specimen);
		if (contrast >= 4.5) continue;
		const { height, width } = specimen.getBoundingClientRect();
		failures.push({
			message:
				`${appearance.theme} ${appearance.mode} ${id}: ${contrast.toFixed(2)}:1 ` +
				`at ${x.toFixed(0)},${y.toFixed(0)}px of ${width.toFixed(0)}x${height.toFixed(0)}px`,
			relativeY: y / height,
		});
	}
	return failures;
}

for (const appearance of appearances) {
	test(`onSolid text keeps 4.5:1 over every solid fill and finish in ${appearance.theme} ${appearance.mode}`, async () => {
		const failures = await contrastFailures(appearance);

		expect(failures.map(({ message }) => message)).toEqual([]);
	});
}

// The finish is transparent at both ends, so only sampling between them finds the failure.
for (const mode of ['light', 'dark'] as const) {
	test(`reports a failure in the middle of a gradient in ${mode} mode`, async () => {
		const failures = await contrastFailures({ mode, theme: 'midBandFailure' });

		expect(failures).not.toEqual([]);
		for (const { message, relativeY } of failures) {
			expect(message).toMatch(
				new RegExp(
					`^midBandFailure ${mode} (${SEMANTIC_ROLES.join('|')}) (rest|hover|pressed|pressed low Button): ` +
						String.raw`\d\.\d\d:1 at \d+,\d+px of \d+x\d+px$`,
				),
			);
			expect(relativeY).toBeGreaterThan(0.3);
			expect(relativeY).toBeLessThan(0.7);
		}
	});
}
