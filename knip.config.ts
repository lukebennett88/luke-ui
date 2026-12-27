import type { KnipConfig } from 'knip';

export default {
	rules: {
		cycles: 'error',
	},
	workspaces: {
		'.': {
			entry: ['functions/**/*.ts'],
			project: ['functions/**/*.ts'],
		},
		'.github/scripts': {
			// These scripts run as CLIs, so Knip can flag exports that no other script imports.
			entry: [
				'clean.ts',
				'sync-vite-plus-pins.ts',
				'visual-ci.ts',
				'visual-impact.ts',
				'visual-local.ts',
				'visual-review.ts',
			],
			includeEntryExports: true,
			project: ['*.ts'],
		},
		'apps/docs': {
			entry: [
				'scripts/**/*.ts',
				'src/routes/**/*.ts',
				'src/routes/**/*.tsx',
				'src/examples/**/*',
				// Entry only: Knip has no CSS compiler to trace its imports.
				'src/styles/app.css',
				'content/**/*.mdx',
			],
			project: ['src/**/*.{ts,tsx}', 'content/**/*.mdx'],
		},
		'apps/reference-app': {
			project: ['src/**/*.{ts,tsx}'],
		},
		'apps/squint': {
			entry: ['src/routes/**/*.tsx'],
			project: ['src/**/*.{ts,tsx}', 'vite.plugins.ts'],
		},
		evals: {
			// The tasks and the fixture run in a sandbox, which `src/assemble.ts` fills by path.
			entry: [
				'reference-cli.mjs',
				'tasks/*/grade.ts',
				'tasks/*/known-{bad,bypass,good}/app.tsx',
				'fixture/src/main.tsx',
			],
			// The fixture's Vite config uses the plugin its own manifest installs.
			project: ['**/*.{ts,tsx,mjs}', '!fixture/vite.config.ts'],
		},
		'packages/@luke-ui/react': {
			entry: ['src/exports/**/*.ts', 'src/core/styles/index.css.ts', 'scripts/**/*.ts'],
			project: ['src/**/*.{ts,tsx}'],
		},
		'packages/@luke-ui/theme-build': {
			// Pack loads it for `publint: true` in the shared config, which knip does not trace.
			ignoreDependencies: ['publint'],
		},
		'packages/@luke-ui/theme-paper': {
			// The build copies their font files by module specifier from `vite.config.ts`.
			ignoreDependencies: [
				'@fontsource-variable/geist',
				'@fontsource-variable/geist-mono',
				'@fontsource/geist-serif',
			],
			project: ['src/**/*.ts'],
		},
		'packages/@luke-ui/theme-tactile': {
			// The build copies their font files by module specifier from `vite.config.ts`.
			ignoreDependencies: [
				'@fontsource-variable/bricolage-grotesque',
				'@fontsource-variable/public-sans',
				'@fontsource/dm-mono',
			],
			project: ['src/**/*.ts'],
		},
	},
} satisfies KnipConfig;
