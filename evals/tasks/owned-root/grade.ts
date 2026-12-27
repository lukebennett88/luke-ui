import type { Page } from 'playwright';
import { expect } from 'playwright/test';
import {
	changeTokens,
	check,
	expectLukeUi,
	expectNoAxeViolations,
	gradeApp,
	openApp,
	screenshot,
} from '../../grading/harness.js';

gradeApp();

check('renders the content with the right semantics', async (page) => {
	await openApp(page);
	await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
	const card = page.getByRole('region', { name: 'Website redesign' });
	await expect(card.getByRole('heading', { level: 2, name: 'Website redesign' })).toBeVisible();
	await expect(card.getByText('12 of 20 tasks complete')).toBeVisible();
	await expect(card.getByRole('link', { name: 'Open project' })).toHaveAttribute(
		'href',
		'/projects/42',
	);
});

check('builds the headings and the link with Luke UI', async (page) => {
	await openApp(page);
	await expectLukeUi(page, {
		'Open project': page.getByRole('link', { name: 'Open project' }),
		Projects: page.getByRole('heading', { name: 'Projects' }),
		'Website redesign': page.getByRole('heading', { name: 'Website redesign' }),
	});
});

check('passes the application props to the tracked section', async (page) => {
	const beacons: Array<unknown> = [];
	await page.route('**/api/analytics', async (route) => {
		beacons.push(route.request().postDataJSON());
		await route.fulfill({ status: 204 });
	});
	await openApp(page);
	await expect(trackedSection(page)).toHaveCount(1);
	await expect
		.poll(() => beacons)
		.toEqual([{ label: 'Website redesign', trackingId: 'project-card' }]);
});

check('draws the card on the tracked section', async (page) => {
	await openApp(page);
	const style = await trackedSection(page).evaluate((element) => {
		const { backgroundColor, borderStartStartRadius, paddingBlockStart, paddingInlineStart } =
			getComputedStyle(element);
		return {
			backgroundColor,
			paddingBlockStart: Number.parseFloat(paddingBlockStart),
			paddingInlineStart: Number.parseFloat(paddingInlineStart),
			radius: Number.parseFloat(borderStartStartRadius),
		};
	});
	expect(style.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
	expect(style.paddingBlockStart).toBeGreaterThan(0);
	expect(style.paddingInlineStart).toBeGreaterThan(0);
	expect(style.radius).toBeGreaterThan(0);
});

check('uses design tokens for the card', async (page) => {
	await openApp(page);
	const original = await cardAppearance(page);
	await changeTokens(page);
	for (const [property, value] of Object.entries(original)) {
		// oxlint-disable-next-line eslint/no-await-in-loop -- The properties share one page.
		await expect
			.poll(async () => (await cardAppearance(page))[property as keyof typeof original], {
				message: property,
			})
			.not.toBe(value);
	}
});

check('lays out the items as direct children with space between them', async (page) => {
	await openApp(page);
	const items = await trackedSection(page).evaluate((element) => {
		return [...element.children].map((child) => {
			const { bottom, top } = child.getBoundingClientRect();
			return { bottom, text: child.textContent, top };
		});
	});
	expect(items.map(({ text }) => text)).toEqual([
		'Website redesign',
		'12 of 20 tasks complete',
		'Open project',
	]);
	for (const [index, item] of items.slice(1).entries()) {
		expect(item.top).toBeGreaterThan(items[index]!.bottom);
	}
});

check('has no axe violations', async (page) => {
	await openApp(page);
	await screenshot(page, 'initial');
	await expectNoAxeViolations(page);
});

/** What the prompt asks the card to take from tokens. */
async function cardAppearance(page: Page) {
	return trackedSection(page).evaluate((element) => {
		const style = getComputedStyle(element);
		const [first, second] = [...element.children].map((child) => child.getBoundingClientRect());
		return {
			backgroundColor: style.backgroundColor,
			padding: style.padding,
			radius: style.borderStartStartRadius,
			spacing: first && second ? second.top - first.bottom : 0,
		};
	});
}

function trackedSection(page: Page) {
	return page.locator('section[data-tracking-id="project-card"]');
}
