#!/usr/bin/env node
import { readFileSync } from 'node:fs';

interface StylesheetIndex {
	common: Array<number>;
	entries: Record<string, Array<number>>;
	offsets: Array<number>;
}

const names = process.argv.slice(2);
if (!names.length) throw new Error('Usage: luke-ui-css button text ...');

const { common, entries, offsets } = JSON.parse(
	readFileSync(new URL('./stylesheet.json', import.meta.url), 'utf8'),
) as StylesheetIndex;
const selected = new Set(common);
for (const name of names) {
	if (!Object.hasOwn(entries, name)) throw new Error(`Unknown @luke-ui/react entrypoint: ${name}`);
	for (const index of entries[name] ?? []) selected.add(index);
}

const css = readFileSync(new URL('./stylesheet.css', import.meta.url), 'utf8');
for (const [index, start] of offsets.entries()) {
	if (selected.has(index)) process.stdout.write(css.slice(start, offsets[index + 1]));
}
