#!/usr/bin/env node
import { readFileSync } from 'node:fs';

interface StylesheetIndex {
	common: Array<number>;
	entries: Record<string, Array<number>>;
	offsets: Array<number>;
}

const usage =
	'Usage: luke-ui-css <entrypoint...>\nExample: luke-ui-css button text > src/luke-ui.css';

/** Ends without a stack trace, because every failure here is a mistake in the arguments. */
function fail(message: string): never {
	process.stderr.write(`${message}\n`);
	process.exit(1);
}

const names = process.argv.slice(2);
if (names.includes('--help')) {
	process.stdout.write(`${usage}\n`);
	process.exit();
}
if (!names.length) fail(usage);

const { common, entries, offsets } = JSON.parse(
	readFileSync(new URL('./stylesheet.json', import.meta.url), 'utf8'),
) as StylesheetIndex;
const unknown = names.filter((name) => !Object.hasOwn(entries, name));
if (unknown.length) {
	fail(
		`Unknown @luke-ui/react entrypoints: ${unknown.join(', ')}\nAvailable: ${Object.keys(entries).toSorted().join(', ')}`,
	);
}
const selected = new Set([...common, ...names.flatMap((name) => entries[name] ?? [])]);

const css = readFileSync(new URL('./stylesheet.css', import.meta.url), 'utf8');
for (const [index, start] of offsets.entries()) {
	if (selected.has(index)) process.stdout.write(css.slice(start, offsets[index + 1]));
}
