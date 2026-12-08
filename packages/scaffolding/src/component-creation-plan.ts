import * as z from 'zod';
import { renderComponentPropsTable } from './creation-plan-docs.js';
import type { CreationWork, PlanFile } from './creation-plan-types.js';
import { toCamelCase, toDisplayName, toKebabCase, validateScaffoldName } from './naming.js';

/** Docs groups the component generator can place a guide in. */
export const DOC_GROUPS = [
	'actions',
	'feedback',
	'forms',
	'layout',
	'overlays',
	'typography',
	'visuals',
] as const;

export interface ComponentCreationPlan {
	expected: {
		hostedDocsPath: string;
		packageDocsSlug: string;
		packageExportPath: string;
		exampleSlug: string;
	};
	files: Array<PlanFile>;
}

interface ComponentCreationWork extends ComponentCreationPlan, CreationWork {}

const componentAnswersSchema = z.object({
	docsGroup: z.enum(DOC_GROUPS),
	name: z.string(),
});

export type CreateComponentInput = z.input<typeof componentAnswersSchema>;
type ParsedComponentAnswers = z.output<typeof componentAnswersSchema>;

export function validateComponentName(value: unknown): true | string {
	return validateScaffoldName(value, 'component');
}

export function parseComponentAnswers(answers: unknown): ParsedComponentAnswers {
	const parsed = componentAnswersSchema.parse(answers);
	const nameCheck = validateComponentName(parsed.name);
	if (nameCheck !== true) {
		throw new Error(nameCheck);
	}
	return parsed;
}

export function createComponentPlan(answers: CreateComponentInput): ComponentCreationPlan {
	const { expected, files } = createComponentWork(parseComponentAnswers(answers));
	return { expected, files };
}

export function createComponentWork(input: ParsedComponentAnswers): ComponentCreationWork {
	const name = toKebabCase(input.name);
	const docsGroup = input.docsGroup;
	const displayName = toDisplayName(name);
	const pascalName = displayName.replaceAll(' ', '');
	const camelName = toCamelCase(name);
	const recipeName = `${camelName}Recipe`;
	const packagePath = `@luke-ui/react/${name}`;

	const files: Array<PlanFile> = [
		{
			contents: renderComponentSource({
				camelName,
				name,
				packagePath,
				pascalName,
				recipeName,
			}),
			path: `packages/@luke-ui/react/src/core/${name}/${name}.tsx`,
		},
		{
			contents: renderPackageExport({ name, pascalName }),
			path: `packages/@luke-ui/react/src/exports/${name}.ts`,
		},
		{
			contents: renderRecipe({ recipeName }),
			path: `packages/@luke-ui/react/src/core/${name}/recipe.css.ts`,
		},
		{
			contents: renderHostedExample({ name, pascalName }),
			path: `apps/docs/src/examples/${name}/basic.tsx`,
		},
		{
			contents: renderHostedDocsPage({ displayName, docsGroup, name, pascalName }),
			path: `apps/docs/content/docs/components/${docsGroup}/${name}.mdx`,
		},
	];

	return {
		expected: {
			exampleSlug: `${name}/basic`,
			hostedDocsPath: `components/${docsGroup}/${name}`,
			packageDocsSlug: name,
			packageExportPath: `./${name}`,
		},
		files,
		importEdits: [
			{
				kind: 'import',
				line: `import '../${name}/recipe.css.js';`,
				path: 'packages/@luke-ui/react/src/core/styles/modules.css.ts',
			},
		],
		jsonEdits: [
			{
				entry: `./${name}`,
				key: 'exports',
				kind: 'object-entry-add',
				path: 'packages/@luke-ui/react/package.json',
				value: `./dist/${name}.js`,
			},
			{
				key: 'pages',
				kind: 'array-add-prefix-sorted',
				path: 'apps/docs/content/docs/components/meta.json',
				sectionHeader: `---${toDisplayName(docsGroup)}---`,
				title: toDisplayName(docsGroup),
				value: `${docsGroup}/${name}`,
			},
			{
				key: 'pages',
				kind: 'array-add-sorted',
				path: `apps/docs/content/docs/components/${docsGroup}/meta.json`,
				title: toDisplayName(docsGroup),
				value: name,
			},
		],
		textFileInserts: [],
	};
}

function renderComponentSource(input: {
	camelName: string;
	name: string;
	packagePath: string;
	pascalName: string;
	recipeName: string;
}): string {
	return `import type { ComponentProps, JSX } from 'react';
import { cx } from '../../shared/utils/utils.js';
import type { Prettify } from '../types/prettify.js';
import { ${input.recipeName} } from './recipe.css.js';

interface _${input.pascalName}Props extends ComponentProps<'div'> {}

/** Props for \`${input.pascalName}\`. */
export type ${input.pascalName}Props = Prettify<_${input.pascalName}Props>;

/** ${input.pascalName}. See \`${input.pascalName}Props\`. */
export function ${input.pascalName}(props: ${input.pascalName}Props): JSX.Element {
	const { className, ...divProps } = props;
	return <div {...divProps} className={cx(${input.recipeName}(), className)} />;
}
`;
}

function renderPackageExport(input: { name: string; pascalName: string }): string {
	return `export { ${input.pascalName}, type ${input.pascalName}Props } from '../core/${input.name}/${input.name}.js';
`;
}

function renderHostedExample(input: { name: string; pascalName: string }): string {
	return `import { ${input.pascalName} } from '@luke-ui/react/${input.name}';

export default () => {
	return <${input.pascalName}>${input.pascalName}</${input.pascalName}>;
};
`;
}

const GROUPS_REQUIRING_ACCESSIBILITY = new Set<(typeof DOC_GROUPS)[number]>([
	'actions',
	'feedback',
	'forms',
	'overlays',
]);

function renderHostedDocsPage(input: {
	displayName: string;
	docsGroup: (typeof DOC_GROUPS)[number];
	name: string;
	pascalName: string;
}): string {
	const propsPath = `packages/@luke-ui/react/src/core/${input.name}/${input.name}.tsx`;
	const propsTable = renderComponentPropsTable({
		name: `${input.pascalName}Props`,
		path: propsPath,
	});
	const accessibilitySection = GROUPS_REQUIRING_ACCESSIBILITY.has(input.docsGroup)
		? '## Accessibility\n\n'
		: '';

	return `---
title: ${input.displayName}
source: packages/@luke-ui/react/src/exports/${input.name}.ts
---

<ExampleBlock
	src="${input.name}/basic"
	title="${input.displayName}: Basic"
/>

${accessibilitySection}## API

${propsTable}
`;
}

function renderRecipe(input: { recipeName: string }): string {
	return `import { recipe } from '../styles/recipe.js';

export const ${input.recipeName} = recipe({
	base: {
		display: 'inline-flex',
	},
});
`;
}
