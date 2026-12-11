import { Box } from '@luke-ui/react/box';
import { HeadingLevels } from '@luke-ui/react/heading';
import { Stack } from '@luke-ui/react/stack';
import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { staticFunctionMiddleware } from '@tanstack/start-static-server-functions';
import type { SoftwareSourceCode, WithContext } from 'schema-dts';
import { license } from '../../../../packages/@luke-ui/react/package.json';
import { HomeEntryPoints } from '../components/home-entry-points.js';
import { HomeHero } from '../components/home-hero.js';
import { HomeSpecimen } from '../components/home-specimen.js';
import { withBasePath } from '../lib/base-path.js';
import { GITHUB_REPO_URL } from '../lib/github.js';
import { HOME_INTRO } from '../lib/home-content.js';
import { resolvePageHeadMeta } from '../lib/page-head.js';
import { siteUrl } from '../lib/site-url.js';
import { SiteFrame } from '../navigation/site-frame.js';

export const Route = createFileRoute('/')({
	component: Home,
	loader: () => loadStructuredData(),
	head: ({ loaderData }) => ({
		links: [
			{ href: `${siteUrl()}/`, rel: 'canonical' },
			{
				href: withBasePath('/index.md', import.meta.env.BASE_URL),
				rel: 'alternate',
				type: 'text/markdown',
			},
			{ href: withBasePath('/llms.txt', import.meta.env.BASE_URL), rel: 'describedby' },
		],
		meta: resolvePageHeadMeta({ title: 'Luke UI', description: HOME_INTRO, url: `${siteUrl()}/` }),
		// The structured data comes from the loader, so the server and the client render the same
		// head scripts. A server-only branch here would leave the client without the script, and React
		// would warn about the mismatch while hydrating the head.
		scripts: loaderData
			? [{ type: 'application/ld+json', children: loaderData.structuredData }]
			: [],
	}),
});

// A server function keeps the JSON-LD and its types out of the client bundle, which
// `check-metadata-output.ts` asserts. The loader still delivers the result to the client, so the
// client renders the same head script as the server.
const loadStructuredData = createServerFn({ method: 'GET' })
	// staticFunctionMiddleware breaks Vite HMR in dev, so apply it only in the production build.
	.middleware(import.meta.env.PROD ? [staticFunctionMiddleware] : [])
	.handler(() => ({
		structuredData: JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'SoftwareSourceCode',
			name: 'Luke UI',
			description: HOME_INTRO,
			url: `${siteUrl()}/`,
			codeRepository: GITHUB_REPO_URL,
			license: `https://spdx.org/licenses/${license}.html`,
			programmingLanguage: 'TypeScript',
		} satisfies WithContext<SoftwareSourceCode>).replaceAll('<', '\\u003c'),
	}));

// A plain Box rather than Container: Container establishes a query container, and the sheet and
// entry-point columns should follow the viewport like the rest of the frame.
function Home() {
	return (
		<SiteFrame>
			<Box
				marginInline="auto"
				paddingBlock={{
					initial: 'space.48',
					bp768: 'space.64',
					bp1024: 'space.96',
				}}
				paddingInline={{
					initial: 'space.16',
					bp768: 'space.32',
					bp1024: 'space.48',
				}}
				style={{ maxInlineSize: '76rem' }}
			>
				<HeadingLevels base={1}>
					<Stack gap={{ initial: 'space.64', bp1024: 'space.96' }}>
						<HomeHero />
						<HomeSpecimen />
						<HomeEntryPoints />
					</Stack>
				</HeadingLevels>
			</Box>
		</SiteFrame>
	);
}
