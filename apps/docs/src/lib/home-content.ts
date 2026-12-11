/** The homepage copy, shared by the page and its `/index.md` twin. */

export const HOME_TITLE = 'React components built on React Aria';

/** The homepage lead sentence, also used as the page description and the `/llms.txt` summary. */
export const HOME_INTRO =
	'Luke UI is a React design system with a focus on accessibility, type safety, flexibility, and developer experience.';

export const INSTALL_COMMAND = 'pnpm add @luke-ui/react react-aria-components';

/** Where the hero sends a reader first. */
export const HOME_LINKS: { components: string; start: string } = {
	components: '/components',
	start: '/docs/installation',
};

interface HomeSection {
	description: string;
	href: string;
	title: string;
}

export type HomeFactId = 'accessibility' | 'developerExperience' | 'flexibility' | 'typeSafety';

interface HomeFact {
	/** One or two sentences. Text between backticks renders as code. */
	description: string;
	id: HomeFactId;
	link?: { href: string; label: string };
	/** A factual line set apart from the description. */
	note?: string;
	title: string;
}

/** The four facts the homepage shows, each beside a demonstration, in reading order. */
export const HOME_FACTS: ReadonlyArray<HomeFact> = [
	{
		description:
			'Luke UI builds on React Aria Components for keyboard interaction, focus management, and assistive technology support. Every guide for an interactive component has an accessibility section.',
		id: 'accessibility',
		title: 'Accessibility',
	},
	{
		description:
			'Props, design tokens, and responsive values are typed, so an unsupported value fails type checking.',
		id: 'typeSafety',
		title: 'Type safety',
	},
	{
		description:
			"A theme starts from an accent colour, a neutral style, and fonts. `defineTheme` compiles it to static CSS. When a component's structure doesn't fit, compose its primitives.",
		id: 'flexibility',
		link: { href: '/docs/authoring-a-theme', label: 'Authoring a theme' },
		note: 'Compiling a theme fails if its colours miss WCAG 2.2 AA contrast.',
		title: 'Flexibility',
	},
	{
		description:
			'Import each component from its own path. Styles ship as static CSS, and theming needs no React provider.',
		id: 'developerExperience',
		link: { href: '/playground', label: 'Open the playground' },
		title: 'Developer experience',
	},
];

/** The line beside the list of docs sections. */
export const HOME_SECTIONS_INTRO =
	'Each component page has runnable examples you can open in the playground.';

/** The sections the homepage links to, in reading order. */
export const HOME_SECTIONS: ReadonlyArray<HomeSection> = [
	{
		description: 'Install Luke UI and a theme, and render a component.',
		href: HOME_LINKS.start,
		title: 'Installation',
	},
	{
		description: 'Style components, build layouts, and compose primitives.',
		href: '/docs/styling',
		title: 'Foundations',
	},
	{
		description: 'Start from an example theme, set the colour mode, or author your own.',
		href: '/docs/theming',
		title: 'Theming',
	},
	{
		description: 'Build forms with browser validation, React Hook Form, or TanStack Form.',
		href: '/docs/forms',
		title: 'Forms',
	},
	{
		description: 'Composed components, layout utilities, and the primitives beneath them.',
		href: HOME_LINKS.components,
		title: 'Components',
	},
	{
		description: 'Edit an example with autocomplete and type errors, and preview the result.',
		href: '/playground',
		title: 'Playground',
	},
];

/** Renders a Markdown version of the homepage. */
export function homeMarkdown(): string {
	const lines = [`# ${HOME_TITLE}`, '', HOME_INTRO, '', '```sh', INSTALL_COMMAND, '```', ''];
	for (const fact of HOME_FACTS) {
		lines.push(`## ${fact.title}`, '', fact.description, '');
		if (fact.note) lines.push(fact.note, '');
		if (fact.link) lines.push(`[${fact.link.label}](${fact.link.href})`, '');
	}
	lines.push('## Read the docs', '', HOME_SECTIONS_INTRO, '');
	for (const section of HOME_SECTIONS) {
		lines.push(`- [${section.title}](${section.href}): ${section.description}`);
	}
	lines.push('');
	return lines.join('\n');
}
