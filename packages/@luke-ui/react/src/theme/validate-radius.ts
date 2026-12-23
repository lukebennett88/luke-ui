/** Checks a theme's corner radii, for both `defineTheme` inputs and theme foundations. */

import { defaultRadius } from './foundation.js';

/** One problem with a theme's `radius`. */
interface RadiusIssue {
	/** Dot path to the value with the problem, such as `radius.control`. */
	path: string;
	/** What is wrong with the value at `path`. */
	message: string;
}

type RadiusRole = keyof typeof defaultRadius;

/** Each pair is a role and the next larger one, which it must not exceed. */
const ORDERED_PAIRS = [
	['detail', 'control'],
	['control', 'surface'],
] as const;

/** Lists every problem with `radius`. Ordering is checked after defaults fill the omitted roles. */
export function validateRadius(radius: unknown): Array<RadiusIssue> {
	if (radius === undefined) return [];
	if (typeof radius !== 'object' || radius === null || Array.isArray(radius)) {
		return [{ message: 'must be an object', path: 'radius' }];
	}
	const authored: Partial<Record<RadiusRole, unknown>> = radius;
	const issues: Array<RadiusIssue> = [];
	if (Object.hasOwn(radius, 'overlay')) {
		issues.push({ message: 'is not a radius role; use radius.surface', path: 'radius.overlay' });
	}
	for (const role of ['detail', 'control', 'surface'] as const) {
		if (authored[role] !== undefined && !isPixels(authored[role])) {
			issues.push({ message: 'must be a number of pixels, 0 or greater', path: `radius.${role}` });
		}
	}

	const resolve = (role: RadiusRole) => {
		return authored[role] === undefined ? defaultRadius[role] : authored[role];
	};
	const describe = (role: RadiusRole, pixels: number) => {
		const source = authored[role] === undefined ? ', the default' : '';
		return `radius.${role} (${pixels}px${source})`;
	};
	for (const [smaller, larger] of ORDERED_PAIRS) {
		const smallerValue = resolve(smaller);
		const largerValue = resolve(larger);
		// An invalid value has its own issue, so it is not also reported as out of order.
		if (!isPixels(smallerValue) || !isPixels(largerValue) || smallerValue <= largerValue) continue;
		issues.push({
			message: `${describe(smaller, smallerValue)} must not be larger than ${describe(larger, largerValue)}`,
			path: 'radius',
		});
	}
	return issues;
}

/** Whether a radius is a finite, non-negative number of pixels. */
function isPixels(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
