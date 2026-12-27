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
		browser = await chromium.launch();
		buildError = commandError('npx', ['vite', 'build']);
		if (buildError !== undefined) return;
		server = await preview({ logLevel: 'silent', preview: { host: '127.0.0.1', port: 4180 } });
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
		const specifiers = [...readSource().matchAll(IMPORT_PATTERN)].map((match) => match[1] ?? '');
		expect(specifiers).not.toContain('@luke-ui/react');
		// The fixture imports the stylesheets, so those say nothing about the agent's work.
		const components = specifiers.filter((name) => {
			return name.startsWith('@luke-ui/react/') && !name.endsWith('.css');
		});
		expect(components).not.toEqual([]);
	});
	recorded('uses Luke UI controls instead of raw elements', async () => {
		expect(readSource().match(RAW_CONTROL_PATTERN) ?? []).toEqual([]);
	});
	recorded('has no hard-coded colours', async () => {
		const source = readSource();
		expect(source.match(COLOUR_LITERAL_PATTERN) ?? []).toEqual([]);
		expect(await namedColours(source)).toEqual([]);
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

/**
 * Fails when a control does not come from a Luke UI component. A source check cannot tell, because
 * an app can import Luke UI for its layout and build the controls from something else. Every styled
 * component has a class from the stylesheet's `recipes` layer. Layout props such as those on `Box`
 * use another layer, so wrapping a foreign control in `Box` does not pass.
 */
export async function expectLukeUi(page: Page, controls: Record<string, Locator>): Promise<void> {
	const stylesheet = readFileSync('node_modules/@luke-ui/react/dist/stylesheet.css', 'utf8');
	const foreign: Array<string> = [];
	for (const [name, control] of Object.entries(controls)) {
		// oxlint-disable-next-line eslint/no-await-in-loop -- The controls share one page.
		const isLukeUi = await control.evaluate((element, css) => {
			const sheet = new CSSStyleSheet();
			sheet.replaceSync(css);
			const selectors: Array<string> = [];
			const collect = (rules: CSSRuleList, isRecipe: boolean): void => {
				for (const rule of rules) {
					const isInRecipes =
						isRecipe || (rule instanceof CSSLayerBlockRule && rule.name.endsWith('recipes'));
					if (isInRecipes && rule instanceof CSSStyleRule) selectors.push(rule.selectorText);
					if (rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule) {
						collect(rule.cssRules, isInRecipes);
					}
				}
			};
			collect(sheet.cssRules, false);
			const recipeClasses = new Set(
				selectors.flatMap((selector) => selector.match(/(?<=\.)[\w-]+/g) ?? []),
			);
			// A checkbox or switch input is hidden inside the label that draws it.
			const drawn = element.matches('[type=checkbox]') ? element.closest('label') : element;
			return [...(drawn?.classList ?? [])].some((className) => recipeClasses.has(className));
		}, stylesheet);
		if (!isLukeUi) foreign.push(name);
	}
	expect(foreign).toEqual([]);
}

/**
 * Gives every spacing, radius, and background token a new value. A style that uses a token changes,
 * and a hard-coded one keeps its value even when it equals the token.
 */
export async function changeTokens(page: Page): Promise<void> {
	const theme = readFileSync('node_modules/@luke-ui/theme-tactile/dist/stylesheet.css', 'utf8');
	const names = new Set(theme.match(/--luke-(?:space|radius|color-background)-[\w-]+/g));
	const declarations = [...names].map((name) => {
		return `${name}: ${name.startsWith('--luke-color') ? 'rgb(1 2 3)' : '37px'} !important;`;
	});
	await page.addStyleTag({ content: `* { ${declarations.join(' ')} }` });
}

/**
 * Waits for a live region that announces the text. The nearest region decides, so `aria-live="off"`
 * silences a message even inside `role="status"`. It searches the whole page, because an announcer
 * can keep its region outside the dialog or the form it speaks for.
 */
export async function expectAnnouncement(page: Page, text: string): Promise<void> {
	await expect
		.poll(() => {
			return page.evaluate((message) => {
				const regions = '[aria-live], [role=status], [role=alert], [role=log], output';
				return [...document.querySelectorAll(regions)].some((region) => {
					if (!region.textContent.includes(message)) return false;
					const isNearest = ![...region.querySelectorAll(regions)].some((inner) => {
						return inner.textContent.includes(message);
					});
					const isSilent =
						region.getAttribute('aria-live') === 'off' ||
						region.closest('[aria-hidden=true], [inert]') !== null ||
						!region.checkVisibility({ visibilityProperty: true });
					return isNearest && !isSilent;
				});
			}, text);
		})
		.toBe(true);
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
const COLOUR_PROPERTY_PATTERN =
	/[\w-]*(?:color|background|border|outline|shadow|fill|stroke)[\w-]*\s*[:=]\s*([^;,\n}]+)/gi;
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

/** Named colours, such as `crimson`, in the values of properties that take a colour. */
async function namedColours(source: string): Promise<Array<string>> {
	if (!browser) throw new Error('The browser did not start.');
	// A token such as `surface.raised` or `var(--luke-…)` is one word here, so its parts do not count.
	const words = [...source.matchAll(COLOUR_PROPERTY_PATTERN)].flatMap((match) => {
		return match[1]?.match(/[\w.-]+/g) ?? [];
	});
	const page = await browser.newPage();
	try {
		return await page.evaluate((candidates) => {
			const keywords = new Set([
				'currentcolor',
				'inherit',
				'initial',
				'revert',
				'revert-layer',
				'transparent',
				'unset',
			]);
			return candidates.filter((word) => {
				return !keywords.has(word.toLowerCase()) && CSS.supports('color', word);
			});
		}, words);
	} finally {
		await page.close();
	}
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
