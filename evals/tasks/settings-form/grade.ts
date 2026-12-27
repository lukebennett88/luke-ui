import type { Page } from 'playwright';
import { expect } from 'playwright/test';
import {
	check,
	expectAnnouncement,
	expectLukeUi,
	expectNoAxeViolations,
	gradeApp,
	openApp,
	screenshot,
	tabTo,
} from '../../grading/harness.js';

gradeApp();

const EMAIL_ERROR = 'That address belongs to another account.';
const NAME_ERROR = 'That name is taken.';

check('does not send a request while a required field is empty', async (page) => {
	const requests = await serveSettings(page);
	await openApp(page);
	await field(page, 'Display name').fill('Ada');
	await save(page);
	await field(page, 'Contact email').fill('ada@example.com');
	await save(page);
	await expect.poll(() => requests.length).toBe(1);
	expect(requests).toEqual([
		{ contactEmail: 'ada@example.com', displayName: 'Ada', weeklyDigest: false },
	]);
});

check('shows a rejected field and keeps its value', async (page) => {
	await serveSettings(page, { field: 'contactEmail', message: EMAIL_ERROR });
	await openApp(page);
	await fillAndSave(page);
	await expect(page.getByText(EMAIL_ERROR)).toBeVisible();
	await expect(field(page, 'Contact email')).toHaveValue('ada@example.com');
	await expect(field(page, 'Contact email')).toHaveAttribute('aria-invalid', 'true');
	await expect(field(page, 'Contact email')).toHaveAccessibleDescription(new RegExp(EMAIL_ERROR));
	await screenshot(page, 'rejected');
	await expectNoAxeViolations(page);
});

check('moves focus to the rejected input', async (page) => {
	await serveSettings(page, { field: 'contactEmail', message: EMAIL_ERROR });
	await openApp(page);
	await fillAndSave(page);
	await expect(field(page, 'Contact email')).toBeFocused();
});

check('moves focus to whichever input was rejected', async (page) => {
	await serveSettings(page, { field: 'displayName', message: NAME_ERROR });
	await openApp(page);
	await fillAndSave(page);
	await expect(field(page, 'Display name')).toBeFocused();
});

check('announces a successful save', async (page) => {
	await serveSettings(page);
	await openApp(page);
	await fillAndSave(page);
	await expectAnnouncement(page, 'Settings saved.');
	await expect(page.getByText('Settings saved.').first()).toBeVisible();
	await screenshot(page, 'saved');
});

check('builds the fields, switch, and button with Luke UI', async (page) => {
	await openApp(page);
	await expectLukeUi(page, {
		'Contact email': field(page, 'Contact email'),
		'Display name': field(page, 'Display name'),
		'Save changes': page.getByRole('button', { name: 'Save changes' }),
		'Weekly digest': digestSwitch(page),
	});
});

check('names and describes the switch', async (page) => {
	await openApp(page);
	const control = digestSwitch(page);
	await expect(control).not.toBeChecked();
	await expect(control).toHaveAccessibleDescription(/A summary of project activity every Monday\./);
});

check('toggles the switch from its title', async (page) => {
	const requests = await serveSettings(page);
	await openApp(page);
	await page.getByText('Weekly digest', { exact: true }).first().click();
	await expect(digestSwitch(page)).toBeChecked();
	await fillAndSave(page);
	await expect.poll(() => requests.at(-1)).toMatchObject({ weeklyDigest: true });
});

check('toggles the switch from the keyboard', async (page) => {
	await openApp(page);
	await tabTo(page, digestSwitch(page));
	await page.keyboard.press('Space');
	await expect(digestSwitch(page)).toBeChecked();
});

check('places the switch at the end of its row', async (page) => {
	await openApp(page);
	const title = await page.getByText('Weekly digest', { exact: true }).first().boundingBox();
	const control = await digestSwitch(page).boundingBox();
	const email = await field(page, 'Contact email').boundingBox();
	if (!title || !control || !email) throw new Error('The row is not rendered.');
	expect(control.x).toBeGreaterThan(title.x + title.width);
	// The far end of the row, not directly after the title.
	expect(control.x).toBeGreaterThan(email.x + email.width / 2);
	expect(control.y).toBeLessThan(title.y + title.height * 3);
});

check('has no axe violations', async (page) => {
	await openApp(page);
	await screenshot(page, 'initial');
	await expectNoAxeViolations(page);
});

function field(page: Page, name: string) {
	return page.getByRole('textbox', { name });
}

function digestSwitch(page: Page) {
	return page.getByRole('switch', { name: 'Weekly digest' });
}

async function save(page: Page) {
	await page.getByRole('button', { name: 'Save changes' }).click();
}

async function fillAndSave(page: Page) {
	await field(page, 'Display name').fill('Ada');
	await field(page, 'Contact email').fill('ada@example.com');
	await save(page);
}

/** Answers the settings request, and collects the settings each request sends. */
async function serveSettings(page: Page, rejection?: { field: string; message: string }) {
	const requests: Array<unknown> = [];
	await page.route('**/api/settings', async (route) => {
		requests.push(route.request().postDataJSON());
		await (rejection
			? route.fulfill({ json: rejection, status: 422 })
			: route.fulfill({ json: {}, status: 200 }));
	});
	return requests;
}
