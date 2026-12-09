import ibmPlexSansUrl from '@fontsource-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal.woff2?url';
import instrumentSansUrl from '@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2?url';
import jetBrainsMonoUrl from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url';
import ibmPlexMono400Url from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2?url';
import ibmPlexMono600Url from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2?url';
import ibmPlexSerif600Url from '@fontsource/ibm-plex-serif/files/ibm-plex-serif-latin-600-normal.woff2?url';

/** The faces the theme packages ship and the fixture themes name, with the weights each declares. */
const FIXTURE_FACES = [
	{ family: 'IBM Plex Mono', url: ibmPlexMono400Url, weight: '400' },
	{ family: 'IBM Plex Mono', url: ibmPlexMono600Url, weight: '600' },
	{ family: 'IBM Plex Sans', url: ibmPlexSansUrl, weight: '100 700' },
	{ family: 'IBM Plex Serif', url: ibmPlexSerif600Url, weight: '600' },
	{ family: 'Instrument Sans', url: instrumentSansUrl, weight: '400 700' },
	{ family: 'JetBrains Mono', url: jetBrainsMonoUrl, weight: '100 800' },
] as const;

let fontsPromise: Promise<void> | undefined;

/**
 * Loads the font files the theme packages ship, under the families the fixture themes name. Safe to
 * call more than once: later calls reuse the same load. The faces stay for the worker lifetime so
 * mounts and captures share metrics. Browser setup awaits this before each test mounts;
 * `captureVisual` awaits it again so a capture still waits if setup was skipped. Metric-sensitive
 * Capsize tests can also call it directly.
 */
export async function loadFixtureFonts(): Promise<void> {
	fontsPromise ??= loadFixtureFontsOnce();
	await fontsPromise;
}

async function loadFixtureFontsOnce(): Promise<void> {
	// Always register and load these files. An existing face of the same name may be unloaded
	// (awaiting `.loaded` without calling `.load()` hangs) or point at a different binary. Load
	// each face directly: `document.fonts.load('… Family')` would also try to load other faces of
	// the family and can hang or fail on an unloaded or broken registration.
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
