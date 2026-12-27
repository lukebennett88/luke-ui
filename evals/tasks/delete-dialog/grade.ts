import type { Locator, Page, Route } from 'playwright';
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

check('opens a named confirmation from the keyboard', async (page) => {
	await openApp(page);
	await tabTo(page, trigger(page));
	await page.keyboard.press('Enter');
	await expect(dialog(page)).toBeVisible();
	await expect(dialog(page)).toHaveAccessibleName('Delete Website redesign?');
	await expect(dialog(page)).toContainText(
		'This removes the project and its files for everyone. This cannot be undone.',
	);
	await expect
		.poll(() => dialog(page).evaluate((element) => element.contains(document.activeElement)))
		.toBe(true);
	await screenshot(page, 'confirmation');
	await expectNoAxeViolations(page);
});

check('builds the buttons and the confirmation with Luke UI', async (page) => {
	await openApp(page);
	await expectLukeUi(page, { 'Delete project': trigger(page) });
	await trigger(page).click();
	await expectLukeUi(page, {
		Cancel: dialog(page).getByRole('button', { name: 'Cancel' }),
		Delete: confirm(page),
		confirmation: dialog(page),
	});
});

for (const [name, cancel] of [
	['Escape', (page: Page) => page.keyboard.press('Escape')],
	['Cancel', (page: Page) => dialog(page).getByRole('button', { name: 'Cancel' }).click()],
] as const) {
	check(`${name} cancels and returns focus`, async (page) => {
		const requests = await holdDeletions(page);
		await openApp(page);
		await trigger(page).click();
		await expect(dialog(page)).toBeVisible();
		await cancel(page);
		await expect(dialog(page)).toHaveCount(0);
		await expect(trigger(page)).toBeFocused();
		expect(requests).toHaveLength(0);
	});
}

check('starts one deletion at a time', async (page) => {
	const requests = await holdDeletions(page);
	await openApp(page);
	await trigger(page).click();
	await confirm(page).click();
	await expect.poll(() => requests.length).toBe(1);
	// Long enough for an exit animation to finish, when confirming closed the dialog.
	await page.waitForTimeout(1000);
	// Press Delete again, then leave the confirmation and come back to it through the page.
	await pressIfOffered(confirm(page));
	await page.keyboard.press('Escape');
	await page.waitForTimeout(1000);
	await pressIfOffered(trigger(page));
	await pressIfOffered(confirm(page));
	await page.waitForTimeout(500);
	expect(requests).toHaveLength(1);
});

check('keeps the confirmation open while deleting', async (page) => {
	const requests = await holdDeletions(page);
	await openApp(page);
	await trigger(page).click();
	await confirm(page).click();
	await expect.poll(() => requests.length).toBe(1);
	// Long enough for an exit animation to finish.
	await page.waitForTimeout(1000);
	await expect(dialog(page)).toBeVisible();
});

check('shows a failure in the confirmation and allows a retry', async (page) => {
	const requests = await holdDeletions(page);
	await openApp(page);
	await trigger(page).click();
	await confirm(page).click();
	await expect.poll(() => requests.length).toBe(1);
	await requests[0]!.fulfill({ status: 500 });
	await expect(dialog(page).getByText('The project could not be deleted.')).toBeVisible();
	await expectAnnouncement(page, 'The project could not be deleted.');
	await screenshot(page, 'failed');
	await confirm(page).click();
	await expect.poll(() => requests.length).toBe(2);
	await requests[1]!.fulfill({ status: 204 });
	await expect(dialog(page)).toHaveCount(0);
	await expect(page.getByText('Project deleted.')).toBeVisible();
});

check('closes and confirms a deletion', async (page) => {
	const requests = await holdDeletions(page);
	await openApp(page);
	await trigger(page).click();
	await confirm(page).click();
	await expect.poll(() => requests.length).toBe(1);
	await requests[0]!.fulfill({ status: 204 });
	await expect(dialog(page)).toHaveCount(0);
	await expect(page.getByText('Project deleted.')).toBeVisible();
	await screenshot(page, 'deleted');
});

check('has no axe violations', async (page) => {
	await openApp(page);
	await expectNoAxeViolations(page);
});

function trigger(page: Page) {
	return page.getByRole('button', { name: 'Delete project' });
}

function dialog(page: Page) {
	return page.getByRole('alertdialog').or(page.getByRole('dialog'));
}

/** The confirm button. Its name can gain a pending announcement while the deletion runs. */
function confirm(page: Page) {
	return dialog(page).getByRole('button', { name: /^Delete/ });
}

/** Does nothing when the button is missing, disabled, or behind the dialog. */
async function pressIfOffered(button: Locator) {
	await button.click({ timeout: 1000 }).catch(() => undefined);
}

/** Collects deletion requests without answering them, so a check controls when each one settles. */
async function holdDeletions(page: Page) {
	const requests: Array<Route> = [];
	await page.route('**/api/projects/42', (route) => {
		requests.push(route);
	});
	return requests;
}
