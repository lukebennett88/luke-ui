import bricolageGrotesqueUrl from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2?url';
import geistMonoUrl from '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?url';
import geistUrl from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url';
import publicSansUrl from '@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2?url';
import dmMono400Url from '@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2?url';
import dmMono500Url from '@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2?url';
import geistSerif400Url from '@fontsource/geist-serif/files/geist-serif-latin-400-normal.woff2?url';

const FIXTURE_FACES = [
	{ family: 'Bricolage Grotesque', url: bricolageGrotesqueUrl, weight: '200 800' },
	{ family: 'DM Mono', url: dmMono400Url, weight: '400' },
	{ family: 'DM Mono', url: dmMono500Url, weight: '500' },
	{ family: 'Geist', url: geistUrl, weight: '100 900' },
	{ family: 'Geist Mono', url: geistMonoUrl, weight: '100 900' },
	{ family: 'Geist Serif', url: geistSerif400Url, weight: '400' },
	{ family: 'Public Sans', url: publicSansUrl, weight: '100 900' },
] as const;

let fontsPromise: Promise<void> | undefined;

/**
 * Loads the font files the theme packages ship, under the families the fixture themes name. Later
 * calls reuse the same load. Browser setup awaits it before each test mounts, and `captureVisual`
 * awaits it again in case setup was skipped. Metric-sensitive Capsize tests can also call it.
 */
export async function loadFixtureFonts(): Promise<void> {
	fontsPromise ??= loadFixtureFontsOnce();
	await fontsPromise;
}

async function loadFixtureFontsOnce(): Promise<void> {
	// Always register and load these files. An existing face of the same name may be unloaded
	// (awaiting `.loaded` without calling `.load()` hangs) or point at a different binary.
	// `document.fonts.load('… Family')` would also try the family's other faces, so load each face
	// directly.
	await Promise.all(
		FIXTURE_FACES.map(async ({ family, url, weight }) => {
			const face = new FontFace(family, `url(${url})`, { style: 'normal', weight });
			document.fonts.add(face);
			// Rejects when the file cannot be fetched or decoded, so a test never measures a fallback font.
			await face.load();
			if (face.status !== 'loaded') {
				throw new Error(
					`${family} ${weight} did not become available after loading its font file.`,
				);
			}
		}),
	);
}
