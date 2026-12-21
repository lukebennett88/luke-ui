import { imageSize } from '../report/schema.js';
import type { Capture, ImageKind } from '../report/schema.js';
import type { DiffRegion } from './diff-regions.js';

export type ImageSize = Pick<DiffRegion, 'height' | 'width'>;
export type ScreenshotKind = Exclude<ImageKind, 'diff'>;
export type ScreenshotSizes = Partial<Record<ScreenshotKind, ImageSize>>;

export const SCREENSHOT_LABELS = { actual: 'After', expected: 'Before' } as const;

export function missingScreenshot(capture: Capture, kind: ScreenshotKind): string | undefined {
	if (capture.status === 'added' && kind === 'expected') return 'No baseline';
	if (capture.status === 'removed' && kind === 'actual') return 'Removed';
	return undefined;
}

/** One coordinate space for both screenshots, even when their sizes differ. */
export function captureWindow(capture: Capture, sizes: ScreenshotSizes): DiffRegion {
	const { actual, expected } = sizes;
	return {
		height: Math.max(capture.height ?? 0, actual?.height ?? 0, expected?.height ?? 0) || 300,
		width: Math.max(capture.width ?? 0, actual?.width ?? 0, expected?.width ?? 0) || 400,
		x: 0,
		y: 0,
	};
}

export function screenshotSize(capture: Capture, kind: ScreenshotKind, sizes: ScreenshotSizes) {
	const size = sizes[kind] ?? imageSize(capture, kind);
	return size?.width && size.height ? size : undefined;
}

/** Pad a region with context while keeping the sample within the shared capture bounds. */
export function regionWindow(region: DiffRegion, full: DiffRegion, isPreview: boolean): DiffRegion {
	const width = Math.min(
		full.width,
		Math.max(region.width + (isPreview ? 0 : 64), isPreview ? 144 : 192),
	);
	const height = Math.min(
		full.height,
		Math.max(region.height + (isPreview ? 0 : 52), isPreview ? 32 : 128),
	);
	return {
		height,
		width,
		x: Math.min(Math.max(0, Math.round(region.x + (region.width - width) / 2)), full.width - width),
		y: Math.min(
			Math.max(0, Math.round(region.y + (region.height - height) / 2)),
			full.height - height,
		),
	};
}
