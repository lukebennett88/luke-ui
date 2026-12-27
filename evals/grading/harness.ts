/**
 * What every task's grading shares: one recorded result per check, a page with the built app open,
 * and the source checks.
 *
 * `src/assemble.ts` bundles this module and a task's `grade.ts` into the fixture's `EVAL.ts`. The
 * runner withholds only `EVAL.ts` and `PROMPT.md` from the agent, so grading in any other file would
 * be visible to it. Everything here runs in the verifier sandbox, against the packages installed
 * there.
 */

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import axe from 'axe-core';
import type { AxeResults } from 'axe-core';
import { chromium } from 'playwright';
import type { Browser, Locator, Page } from 'playwright';
import { expect } from 'playwright/test';
import { preview } from 'vite';
import type { PreviewServer } from 'vite';
import { afterAll, beforeAll, test } from 'vitest';
import { CHECKS_MARKER, SCREENSHOT_MARKER } from './markers.js';
import type { CheckResult } from './markers.js';

const CHECK_TIMEOUT_MS = 60_000;
const SETUP_TIMEOUT_MS = 180_000;

const results: Array<CheckResult> = [];
let browser: Browser | undefined;
let server: PreviewServer | undefined;
let buildError: string | undefined;

/** Registers the setup and the checks that apply to every task. Call it once, before `check`. */
export function gradeApp(): void {
	beforeAll(async () => {
		buildError = commandError('npx', ['vite', 'build']);
		if (buildError !== undefined) return;
		server = await preview({ logLevel: 'silent', preview: { host: '127.0.0.1', port: 4180 } });
		browser = await chromium.launch();
	}, SETUP_TIMEOUT_MS);

	afterAll(async () => {
		// The runner keeps only the test output, so the results leave the sandbox through it.
		process.stdout.write(`\n${CHECKS_MARKER}${JSON.stringify(results)}\n`);
		await browser?.close();
		await server?.close();
	});

	recorded('type checks', async () => {
		expect(commandError('npx', ['tsc', '--noEmit'])).toBeUndefined();
	});
	recorded('production build', async () => {
		expect(buildError).toBeUndefined();
	});
	recorded('imports Luke UI from its component entrypoints', async () => {
		const specifiers = [...readSource().matchAll(IMPORT_PATTERN)].map((match) => match[1]);
		expect(specifiers).not.toContain('@luke-ui/react');
		expect(specifiers.filter((name) => name?.startsWith('@luke-ui/react/'))).not.toEqual([]);
	});
	recorded('uses Luke UI controls instead of raw elements', async () => {
		expect(readSource().match(RAW_CONTROL_PATTERN) ?? []).toEqual([]);
	});
	recorded('has no hard-coded colours', async () => {
		expect(readSource().match(COLOUR_LITERAL_PATTERN) ?? []).toEqual([]);
	});
}

/** One check that uses the built app. It is blocked, not failed, when the app does not build. */
export function check(name: string, run: (page: Page) => Promise<void>): void {
	recorded(name, async () => {
		if (!browser || !server) return 'blocked';
		const page = await browser.newPage({ viewport: { height: 720, width: 960 } });
		page.setDefaultTimeout(5000);
		try {
			await run(page);
		} finally {
			await page.close();
		}
		return undefined;
	});
}

export async function openApp(page: Page): Promise<void> {
	await page.goto('http://127.0.0.1:4180/');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

/** Emits a screenshot for manual review. */
export async function screenshot(page: Page, name: string): Promise<void> {
	const image = await page.screenshot({ animations: 'disabled' });
	process.stdout.write(`\n${SCREENSHOT_MARKER}${name}:${image.toString('base64')}\n`);
}

export async function expectNoAxeViolations(page: Page): Promise<void> {
	await page.addScriptTag({ content: axe.source });
	const { violations } = await page.evaluate(() => {
		return (globalThis as unknown as { axe: { run: () => Promise<AxeResults> } }).axe.run();
	});
	expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ html }) => html) }))).toEqual(
		[],
	);
}

/** Presses Tab until the control has focus, so a check fails when the keyboard cannot reach it. */
export async function tabTo(page: Page, control: Locator): Promise<void> {
	for (let presses = 0; presses < 20; presses += 1) {
		// oxlint-disable-next-line eslint/no-await-in-loop -- Each press depends on the last.
		await page.keyboard.press('Tab');
		// oxlint-disable-next-line eslint/no-await-in-loop -- Each press depends on the last.
		if (await control.evaluate((element) => element === document.activeElement)) return;
	}
	throw new Error('Tab did not reach the control.');
}

const IMPORT_PATTERN = /\b(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;
const RAW_CONTROL_PATTERN = /<(?:button|dialog|input|select|textarea)\b/g;
const COLOUR_LITERAL_PATTERN =
	/#[\da-f]{3,8}\b(?=['"\s;,)])|\b(?:rgb|hsl|oklch|oklab|lab|lch)a?\(/gi;
const COMMENT_PATTERN = /\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm;
const SOURCE_FILE_PATTERN = /\.(?:css|tsx?)$/;

/** Every source file joined, without comments. */
function readSource(): string {
	return readdirSync('src', { encoding: 'utf8', recursive: true })
		.filter((file) => SOURCE_FILE_PATTERN.test(file))
		.map((file) => readFileSync(`src/${file}`, 'utf8'))
		.join('\n')
		.replaceAll(COMMENT_PATTERN, '');
}

/** The output of a failed command, or `undefined` when it succeeds. */
function commandError(command: string, args: Array<string>): string | undefined {
	try {
		execFileSync(command, args, { encoding: 'utf8', stdio: 'pipe' });
		return undefined;
	} catch (error) {
		const { stderr = '', stdout = '' } = error as { stderr?: string; stdout?: string };
		return `${stdout}${stderr}`.trim() || String(error);
	}
}

function recorded(name: string, run: () => Promise<'blocked' | undefined | void>): void {
	test(
		name,
		async (context) => {
			let outcome: 'blocked' | undefined | void;
			try {
				outcome = await run();
			} catch (error) {
				const message = error instanceof Error ? error.message : String(error);
				results.push({ message, name, status: 'failed' });
				throw error;
			}
			results.push({ name, status: outcome ?? 'passed' });
			if (outcome === 'blocked') context.skip();
		},
		CHECK_TIMEOUT_MS,
	);
}
