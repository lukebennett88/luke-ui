import { expect, test } from 'vite-plus/test';
import { setsPointerCursor } from './pointer-cursor.js';

test.each([
	["style({ cursor: 'pointer' })"],
	['style({ cursor: "pointer" })'],
	['style({ cursor: `pointer` })'],
	["style({ 'cursor': 'pointer' })"],
	["style({\n\tcursor:\n\t\t'pointer',\n})"],
	["style({ cursor: isLink ? 'pointer' : 'default' })"],
])('finds the pointer cursor in %j', (source) => {
	expect(setsPointerCursor(source)).toBe(true);
});

test.each([
	["style({ cursor: 'default' })"],
	["style({ cursor: 'default', pointerEvents: 'none' })"],
	["// cursor: 'pointer'"],
	["/**\n * Never set cursor: 'pointer' here.\n */"],
	["style({ cursor: 'default' }) // not cursor: 'pointer'"],
])('ignores %j', (source) => {
	expect(setsPointerCursor(source)).toBe(false);
});
