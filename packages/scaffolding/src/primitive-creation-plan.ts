import * as z from 'zod';
import { renderComponentPropsTable } from './creation-plan-docs.js';
import type { CreationWork, PlanFile } from './creation-plan-types.js';
import { toCamelCase, toDisplayName, toKebabCase, validateScaffoldName } from './naming.js';

export const PRIMITIVE_DEFAULTS = {
	docs: true,
} as const;

export interface PrimitiveCreationPlan {
	expected: {
		packageExportPath: string;
	};
	files: Array<PlanFile>;
}

interface PrimitiveCreationWork extends PrimitiveCreationPlan, CreationWork {}

const primitiveAnswersSchema = z.object({
	docs: z.boolean().default(PRIMITIVE_DEFAULTS.docs),
	name: z.string(),
});

export type CreatePrimitiveInput = z.input<typeof primitiveAnswersSchema>;
type ParsedPrimitiveAnswers = z.output<typeof primitiveAnswersSchema>;

export function validatePrimitiveName(value: unknown): true | string {
	return validateScaffoldName(value, 'primitive');
}

export function parsePrimitiveAnswers(answers: unknown): ParsedPrimitiveAnswers {
	const parsed = primitiveAnswersSchema.parse(answers);
	const nameCheck = validatePrimitiveName(parsed.name);
	if (nameCheck !== true) {
		throw new Error(nameCheck);
	}
	return parsed;
}

export function createPrimitivePlan(answers: CreatePrimitiveInput): PrimitiveCreationPlan {
	const { expected, files } = createPrimitiveWork(parsePrimitiveAnswers(answers));
	return { expected, files };
}

export function createPrimitiveWork(input: ParsedPrimitiveAnswers): PrimitiveCreationWork {
	const name = toKebabCase(input.name);
	const displayName = toDisplayName(name);
	const pascalName = displayName.replaceAll(' ', '');
	const camelName = toCamelCase(name);
	const recipeName = `${camelName}Recipe`;
	const packagePath = `@luke-ui/react/primitives/${name}`;
	const docsTitle = `${displayName} primitive`;

	// Most primitives on main are multi-part compositions without a single root. The scaffold keeps
	// a minimal div and an internal recipe so the public export and stylesheet registration can
	// build; replace both when the real primitive shape is known. The recipe stays unexported from
	// the package until an independent consumer needs it.
	const files: Array<PlanFile> = [
		{
			contents: renderPrimitiveSource({ pascalName, recipeName }),
			path: `packages/@luke-ui/react/src/core/${name}/primitive/${name}.tsx`,
		},
		{
			contents: renderPackageExport({ name, pascalName }),
			path: `packages/@luke-ui/react/src/exports/primitives/${name}.ts`,
		},
		{
			contents: renderRecipe({ recipeName }),
			path: `packages/@luke-ui/react/src/core/${name}/primitive/recipe.css.ts`,
		},
	];

	if (input.docs) {
		files.push(
			{
				contents: renderHostedExample({ packagePath, pascalName }),
				path: `apps/docs/src/examples/${name}-primitive/basic.tsx`,
			},
			{
				contents: renderHostedDocsPage({ docsTitle, name, pascalName }),
				path: `apps/docs/content/docs/components/primitives/${name}.mdx`,
			},
		);
	}

	return {
		expected: {
			packageExportPath: `./primitives/${name}`,
		},
		files,
		importEdits: [
			{
				kind: 'import',
				line: `import '../${name}/primitive/recipe.css.js';`,
				path: 'packages/@luke-ui/react/src/core/styles/modules.css.ts',
			},
		],
		jsonEdits: [
			{
				entry: `./primitives/${name}`,
				key: 'exports',
				kind: 'object-entry-add',
				path: 'packages/@luke-ui/react/package.json',
				value: `./dist/primitives/${name}.js`,
			},
			...(input.docs
				? [
						{
							key: 'pages',
							kind: 'array-add-append-unique',
							path: 'apps/docs/content/docs/components/primitives/meta.json',
							title: 'Primitives',
							value: name,
						} as const,
					]
				: []),
		],
		textFileInserts: [],
	};
}

function renderPrimitiveSource(input: { pascalName: string; recipeName: string }): string {
	return `import type { ComponentProps, JSX } from 'react';
import { cx } from '../../../shared/utils/utils.js';
import type { Prettify } from '../../types/prettify.js';
import { ${input.recipeName} } from './recipe.css.js';

interface _${input.pascalName}Props extends ComponentProps<'div'> {}

/** Props for \`${input.pascalName}\`. */
export type ${input.pascalName}Props = Prettify<_${input.pascalName}Props>;

/** ${input.pascalName} primitive. See \`${input.pascalName}Props\`. */
export function ${input.pascalName}(props: ${input.pascalName}Props): JSX.Element {
	const { className, ...divProps } = props;
	return <div {...divProps} className={cx(${input.recipeName}(), className)} />;
}
`;
}

function renderPackageExport(input: { name: string; pascalName: string }): string {
	return `export { ${input.pascalName}, type ${input.pascalName}Props } from '../../core/${input.name}/primitive/${input.name}.js';
`;
}

function renderRecipe(input: { recipeName: string }): string {
	return `import { recipe } from '../../styles/recipe.js';

export const ${input.recipeName} = recipe({
	base: {},
});
`;
}

function renderHostedExample(input: { packagePath: string; pascalName: string }): string {
	return `import { ${input.pascalName} } from '${input.packagePath}';

export default () => {
	return <${input.pascalName}>${input.pascalName}</${input.pascalName}>;
};
`;
}

function renderHostedDocsPage(input: {
	docsTitle: string;
	name: string;
	pascalName: string;
}): string {
	const exampleSlug = `${input.name}-primitive/basic`;
	const propsPath = `packages/@luke-ui/react/src/core/${input.name}/primitive/${input.name}.tsx`;
	const propsTable = renderComponentPropsTable({
		name: `${input.pascalName}Props`,
		path: propsPath,
	});

	return `---
title: ${input.docsTitle}
source: packages/@luke-ui/react/src/exports/primitives/${input.name}.ts
---

<ExampleBlock
	src="${exampleSlug}"
	title="${input.docsTitle}: Basic"
/>

## API

${propsTable}
`;
}
