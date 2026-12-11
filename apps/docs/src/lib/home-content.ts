/** The homepage copy, shared by the page and its `/index.md` twin. */

export const HOME_TITLE = 'React components built on React Aria';

/** The homepage lead sentence, also used as the page description and the `/llms.txt` summary. */
export const HOME_INTRO =
	'Luke UI is a React design system with a focus on accessibility, type safety, flexibility, and developer experience.';

export const INSTALL_COMMAND = 'pnpm add @luke-ui/react react-aria-components';

interface HomeLink {
	href: string;
	label: string;
}

/** The hero's two actions. */
export const HOME_LINKS: { components: HomeLink; start: HomeLink } = {
	components: { href: '/components', label: 'Browse components' },
	start: { href: '/docs/installation', label: 'Install Luke UI' },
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
	link?: HomeLink;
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
			'Props are typed, including design tokens and responsive values, so an unsupported value fails type checking.',
		id: 'typeSafety',
		title: 'Type safety',
	},
	{
		description:
			"A theme starts from an accent colour, a neutral style, and fonts. `defineTheme` compiles it to a stylesheet, and fails if its colours miss WCAG 2.2 AA contrast. Most interactive components also have primitives to build from when the default structure doesn't fit.",
		id: 'flexibility',
		link: { href: '/docs/authoring-a-theme', label: 'Authoring a theme' },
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

/**
 * How to use the combobox beside the Accessibility fact. Text between backticks renders as a key.
 * The demo starts empty, so typing filters the list.
 */
export const HOME_COMBOBOX_HINT =
	'Focus the field and type to filter the list, or press `↓` to show every option. Press `Enter` to choose.';

export const HOME_SECTIONS_TITLE = 'Read the docs';

/** The line beside the list of docs sections. */
export const HOME_SECTIONS_INTRO =
	'Each component guide has runnable examples that open in the playground.';

/** The sections the homepage links to, in reading order. */
export const HOME_SECTIONS: ReadonlyArray<HomeSection> = [
	{
		description: 'Install Luke UI and a theme, and render a component.',
		href: HOME_LINKS.start.href,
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
		description: 'Browse composed components, layout utilities, and their primitives.',
		href: HOME_LINKS.components.href,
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
		if (fact.link) lines.push(`[${fact.link.label}](${fact.link.href})`, '');
	}
	lines.push(`## ${HOME_SECTIONS_TITLE}`, '', HOME_SECTIONS_INTRO, '');
	for (const section of HOME_SECTIONS) {
		lines.push(`- [${section.title}](${section.href}): ${section.description}`);
	}
	lines.push('');
	return lines.join('\n');
}
