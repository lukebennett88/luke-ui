import type { Capture } from '../report/schema.js';

export type CaptureGroup = {
	captures: Array<Capture>;
	id: string;
	label: string;
};

const THEME_PATTERN = /(?:^|-)(paper|tactile|flat)-(light|dark)$/;
const THEME_ORDER = [
	'paper-light',
	'paper-dark',
	'tactile-light',
	'tactile-dark',
	'flat-light',
	'flat-dark',
];
const FORCED_COLORS = /^forced-colou?rs(?:-|$)/;

export function captureGroup(capture: Capture): Omit<CaptureGroup, 'captures'> {
	if (FORCED_COLORS.test(capture.name)) return { id: 'forced-colours', label: 'Forced colours' };
	return { id: capture.component, label: readable(capture.component, true) };
}

export function captureLabel(capture: Capture): string {
	if (FORCED_COLORS.test(capture.name)) {
		const detail = capture.name.replace(FORCED_COLORS, '');
		const component = readable(capture.component);
		return detail === '' || detail === 'interactions'
			? component
			: `${component} · ${readable(detail)}`;
	}
	const theme = themeOf(capture);
	if (!theme) return readable(capture.name);
	const example = capture.name.replace(THEME_PATTERN, '');
	const label = readable(theme, true);
	return example === '' || example === 'kitchen-sink' ? label : `${readable(example)} · ${label}`;
}

export function groupCaptures(captures: ReadonlyArray<Capture>): Array<CaptureGroup> {
	const groups = new Map<string, CaptureGroup>();
	for (const capture of captures) {
		const info = captureGroup(capture);
		const group = groups.get(info.id);
		if (group) group.captures.push(capture);
		else groups.set(info.id, { ...info, captures: [capture] });
	}
	for (const { captures: items } of groups.values()) {
		items.sort((a, b) => {
			if (a.component !== b.component) return a.component.localeCompare(b.component);
			const exampleA = a.name.replace(THEME_PATTERN, '');
			const exampleB = b.name.replace(THEME_PATTERN, '');
			if (exampleA !== exampleB) return exampleA.localeCompare(exampleB);
			return THEME_ORDER.indexOf(themeOf(a)) - THEME_ORDER.indexOf(themeOf(b));
		});
	}
	return [...groups.values()];
}

function themeOf(capture: Capture) {
	const match = THEME_PATTERN.exec(capture.name);
	return match ? `${match[1]}-${match[2]}` : '';
}

function readable(name: string, titleCase = false) {
	const value = name.replaceAll('-', ' ');
	if (titleCase) return value.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
	return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Finds the next matching capture, wrapping to the start of the report. */
export function findFrom<T>(
	list: ReadonlyArray<T>,
	index: number,
	predicate: (item: T) => boolean,
): T | undefined {
	for (let step = 1; step <= list.length; step += 1) {
		const item = list[(index + step) % list.length];
		if (item !== undefined && predicate(item)) return item;
	}
	return undefined;
}
