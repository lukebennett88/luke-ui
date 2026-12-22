import { defineConfig } from 'vite-plus';
import { docsLintOverrides } from './apps/docs/lint.config.js';
import { referenceAppLintOverrides } from './apps/reference-app/lint.config.js';

export default defineConfig({
	staged: {
		'*.{ts,tsx,js,jsx,mjs}': 'vp lint --deny no-nested-ternary',
	},
	fmt: {
		arrowParens: 'always',
		bracketSameLine: false,
		bracketSpacing: true,
		ignorePatterns: [
			'.source',
			'**/.generated/entries.*',
			'**/.generated/icon-data.*',
			'**/*.hbs',
			'**/dist/**',
			'**/routeTree.gen.ts',
			'node_modules',
		],
		jsxSingleQuote: false,
		overrides: [{ files: ['**/*.css.ts'], options: { sortImports: { sortSideEffects: false } } }],
		printWidth: 100,
		proseWrap: 'always',
		quoteProps: 'as-needed',
		semi: true,
		singleAttributePerLine: false,
		singleQuote: true,
		sortImports: {
			customGroups: [{ elementNamePattern: ['*:*'], groupName: 'protocol' }],
			groups: [
				['side_effect_style', 'side_effect'],
				'protocol',
				['builtin', 'external', 'type-builtin', 'type-external'],
				['subpath', 'internal', 'type-subpath', 'type-internal'],
				['parent', 'sibling', 'index', 'type-parent', 'type-sibling', 'type-index'],
				'unknown',
			],
			ignoreCase: false,
			newlinesBetween: false,
			sortSideEffects: true,
		},
		tabWidth: 2,
		trailingComma: 'all',
		useTabs: true,
	},
	lint: {
		categories: {
			correctness: 'deny',
			perf: 'deny',
			suspicious: 'deny',
		},
		env: {
			browser: true,
			builtin: true,
			es2024: true,
			node: true,
		},
		ignorePatterns: [
			'**/node_modules/**',
			'.source',
			'**/dist/**',
			'**/routeTree.gen.ts',
			'**/*.tsbuildinfo',
		],
		jsPlugins: [
			{
				name: 'react-hooks-js',
				specifier: 'eslint-plugin-react-hooks',
			},
			{
				name: 'vite-plus',
				specifier: 'vite-plus/oxlint-plugin',
			},
		],
		options: {
			// Type-only passes do not see the syntax diagnostics suppressed by inline directives.
			reportUnusedDisableDirectives: process.argv.includes('--type-aware') ? 'off' : 'error',
			typeAware: false,
			typeCheck: false,
		},
		overrides: [
			{
				// CLI scripts use console output to report progress and diagnostics.
				files: ['**/scripts/**/*.ts'],
				rules: {
					'no-console': 'off',
				},
			},
			{
				// Only `@luke-ui/react` runs the React Compiler; use its dep analysis here.
				files: ['packages/@luke-ui/react/src/**/*.{ts,tsx}'],
				rules: {
					'react/exhaustive-deps': 'off',
					'react/exhaustive-effect-dependencies': 'error',
					'react/memo-dependencies': 'error',
					'react/preserve-manual-memoization': 'error',
					'react/capitalized-calls': 'error',
					// Compiler-only: block syntax the compiler cannot handle and APIs that break memoisation.
					'react/incompatible-library': 'error',
					'react/unsupported-syntax': 'error',
					// Compiler memoises context values.
					'react/jsx-no-constructed-context-values': 'off',
					'react-hooks-js/component-hook-factories': 'error',
					'react-hooks-js/config': 'error',
					'react-hooks-js/gating': 'error',
				},
			},
			{
				excludeFiles: [
					'packages/@luke-ui/react/src/theme/**',
					'packages/@luke-ui/react/src/core/styles/**',
					'packages/@luke-ui/react/src/core/use-synchronize-animations/**',
				],
				files: ['packages/@luke-ui/react/src/**/*.browser.test.tsx'],
				rules: {
					// Visual captures walk the appearance matrix one screenshot at a time:
					// each capture resizes the shared viewport, so they cannot be parallelised.
					'no-await-in-loop': 'off',
					'no-restricted-imports': [
						'error',
						{
							paths: [
								{
									message: 'Mount components through src/core/test-utils/render.tsx.',
									name: 'react-dom/client',
								},
							],
						},
					],
				},
			},
			{
				excludeFiles: ['**/*.test.*', '**/__fixtures__/**'],
				files: ['packages/@luke-ui/react/src/core/**/*.{ts,tsx}'],
				rules: {
					'no-restricted-imports': [
						'error',
						{
							patterns: [
								{
									group: ['**/exports/**'],
									message: 'Core modules must not import public export modules.',
								},
							],
						},
					],
				},
			},
			{
				excludeFiles: ['**/*.test.*', '**/__fixtures__/**'],
				files: ['packages/@luke-ui/react/src/theme/**/*.{ts,tsx}'],
				rules: {
					'no-restricted-imports': [
						'error',
						{
							patterns: [
								{
									group: ['**/core/**', '**/exports/**'],
									message: 'Theme modules must not import from core or exports.',
								},
							],
						},
					],
				},
			},
			{
				excludeFiles: ['**/*.test.*', '**/__fixtures__/**'],
				files: ['packages/@luke-ui/react/src/shared/**/*.{ts,tsx}'],
				rules: {
					'no-restricted-imports': [
						'error',
						{
							patterns: [
								{
									group: ['**/core/**', '**/theme/**', '**/exports/**'],
									message: 'Shared modules must not import from core, theme, or exports.',
								},
							],
						},
					],
				},
			},
			{
				// These modules back the browser subpaths, so they must not pull in
				// Node-only code, including the Node-only implementation under `node/`.
				excludeFiles: ['**/*.test.*', 'packages/@luke-ui/playground-core/src/node/**'],
				files: ['packages/@luke-ui/playground-core/src/**/*.ts'],
				rules: {
					'import/no-nodejs-modules': 'error',
					'no-restricted-imports': [
						'error',
						{
							patterns: [
								{
									group: ['**/node/**'],
									message:
										'Browser subpaths must not import Node built-ins or the node/ directory.',
								},
							],
						},
					],
				},
			},
			...docsLintOverrides,
			...referenceAppLintOverrides,
			{
				files: ['**/*.{test,browser.test}.{ts,tsx}'],
				rules: {
					// Nested fixtures in tests often declare helpers that capture nothing; hoisting hurts readability.
					'unicorn/consistent-function-scoping': 'off',
				},
			},
		],
		// Setting `plugins` replaces oxlint defaults, so include unicorn + oxc explicitly.
		plugins: [
			'import',
			'jsdoc',
			'jsx-a11y',
			'node',
			'oxc',
			'react',
			'typescript',
			'unicorn',
			'vitest',
		],
		// Categories deny correctness+perf. Rules below are exceptions, options, or non-category policies.
		rules: {
			'import/consistent-type-specifier-style': ['error', 'prefer-top-level'],
			'import/no-duplicates': 'error',
			'import/no-unassigned-import': ['error', { allow: ['**/*.css', '**/*.css.js'] }],
			'jsdoc/check-access': 'error',
			'jsdoc/empty-tags': 'error',
			'jsdoc/require-yields': 'off',
			'jsx-a11y/prefer-tag-over-role': 'off',
			'no-console': 'error',
			// Internal `_Prop` aliases, `__dirname`, and event-name prefixes are intentional.
			'no-underscore-dangle': 'off',
			'no-var': 'error',
			'prefer-const': 'error',
			'prefer-rest-params': 'error',
			'prefer-spread': 'error',
			// Classic hooks stay repo-wide. Compiler memoization / plugin rules: `@luke-ui/react` only.
			'react/capitalized-calls': 'off',
			'react/exhaustive-effect-dependencies': 'off',
			'react/hooks': 'off',
			// Warn outside compiled code: flags libraries whose APIs break compiler memoisation.
			'react/incompatible-library': 'warn',
			'react/memo-dependencies': 'off',
			'react/no-array-index-key': 'off',
			'react/preserve-manual-memoization': 'off',
			'react/react-in-jsx-scope': 'off',
			'react/rules-of-hooks': 'error',
			'typescript/array-type': ['error', { default: 'generic' }],
			'typescript/consistent-type-imports': [
				'error',
				{ fixStyle: 'separate-type-imports', prefer: 'type-imports' },
			],
			// A method signature is bivariant in its parameters, so it accepts an argument the
			// declaration rules out. `strict` does not cover this: `strictFunctionTypes` exempts method
			// shorthand by design. It matters most where a hand-written interface models an external
			// API and a cast asserts the match, as the docs prop analysis does with ts-morph.
			'typescript/method-signature-style': ['error', 'property'],
			'unicorn/consistent-empty-array-spread': 'error',
			'unicorn/no-abusive-eslint-disable': 'error',
			'unicorn/no-array-reduce': 'error',
			'unicorn/no-typeof-undefined': 'error',
			'unicorn/no-unnecessary-slice-end': 'error',
			'unicorn/no-useless-promise-resolve-reject': 'error',
			// Image/media element handlers commonly use `onload` / `onerror` properties.
			'unicorn/prefer-add-event-listener': 'off',
			'unicorn/prefer-array-index-of': 'error',
			'unicorn/prefer-array-some': 'error',
			'unicorn/prefer-native-coercion-functions': 'error',
			'unicorn/prefer-node-protocol': 'error',
			'unicorn/prefer-optional-catch-binding': 'error',
			'vite-plus/prefer-vite-plus-imports': 'error',
			'vitest/expect-expect': [
				'error',
				{
					// Type tests use these assertion helpers, which the rule does not recognise by default.
					assertFunctionNames: [
						'assertType',
						'captureVisual',
						'captureVisualAppearance',
						'expect',
						'expectAccessibleNameWords',
						'expectAxeContrastPasses',
						'expectNoAxeViolations',
						'expectTypeOf',
					],
				},
			],
			// Table-driven suites pass string variables as titles; oxlint flags those even with `allowArguments`.
			'vitest/valid-title': 'off',
		},
		// The root check handles syntax rules once. Scoped tasks add only type-aware diagnostics.
		...(process.argv.includes('--type-aware')
			? {
					categories: {
						correctness: 'off',
						perf: 'off',
						suspicious: 'off',
					},
					jsPlugins: [],
					overrides: [
						{
							// The playground compiler intentionally executes editor code with new Function.
							files: ['packages/@luke-ui/playground-core/src/compiler.ts'],
							rules: { 'typescript/no-implied-eval': 'off' },
						},
					],
					plugins: ['typescript'],
					rules: {
						'typescript/await-thenable': 'deny',
						'typescript/consistent-type-exports': [
							'error',
							{
								fixMixedExportsWithInlineTypeSpecifier: false,
							},
						],
						'typescript/no-array-delete': 'deny',
						'typescript/no-base-to-string': 'deny',
						'typescript/no-duplicate-type-constituents': 'deny',
						'typescript/no-floating-promises': 'deny',
						'typescript/no-for-in-array': 'deny',
						'typescript/no-implied-eval': 'deny',
						'typescript/no-meaningless-void-operator': 'deny',
						'typescript/no-misused-spread': 'deny',
						'typescript/no-redundant-type-constituents': 'deny',
						'typescript/no-unsafe-unary-minus': 'deny',
						'typescript/no-useless-default-assignment': 'deny',
						'typescript/require-array-sort-compare': 'deny',
						'typescript/restrict-template-expressions': 'deny',
						'typescript/unbound-method': 'deny',
						'typescript/no-unnecessary-boolean-literal-compare': 'deny',
						'typescript/no-unnecessary-template-expression': 'deny',
						'typescript/no-unsafe-enum-comparison': 'deny',
					},
				}
			: {}),
	},
});
