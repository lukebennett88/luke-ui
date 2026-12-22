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
			// Each file runs as a CLI from a package script, a root script or a workflow. Their exports
			// have no importer unless another script imports them, so report those too.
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
				// Compiled to an inline-able IIFE by the `pack` config in vite.config.ts.
				'src/playground/editor-skeleton-script.ts',
				'src/lib/theme-prefs-script.ts',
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
		'packages/@luke-ui/playground-core': {
			entry: [
				'src/compiler.ts',
				'src/format.ts',
				'src/hash.ts',
				'src/node/generate.ts',
				'src/protocol.ts',
				'src/specifiers.ts',
			],
			project: ['src/**/*.ts'],
		},
		'packages/@luke-ui/react': {
			entry: [
				'src/exports/**/*.ts',
				'src/core/stylesheet.css.ts',
				'src/core/styles/index.css.ts',
				'scripts/**/*.ts',
			],
			project: ['src/**/*.{ts,tsx}'],
		},
		'packages/@luke-ui/theme-build': {
			// Pack loads it for `publint: true` in the shared config, which knip does not trace.
			ignoreDependencies: ['publint'],
		},
		'packages/@luke-ui/theme-paper': {
			entry: ['src/index.ts', 'src/input.ts'],
			// The build copies their font files by module specifier from `vite.config.ts`.
			ignoreDependencies: [
				'@fontsource-variable/geist',
				'@fontsource-variable/geist-mono',
				'@fontsource/geist-serif',
			],
			project: ['src/**/*.ts'],
		},
		'packages/@luke-ui/theme-tactile': {
			entry: ['src/index.ts', 'src/input.ts'],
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
