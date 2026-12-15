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

export type HomeAccessibilityAreaId = 'contrast' | 'keyboard' | 'preferences' | 'screenReaders';

interface HomeAccessibilityArea {
	description: string;
	id: HomeAccessibilityAreaId;
	title: string;
}

/** The accessibility work the Accessibility fact lists, one plain sentence each. */
export const HOME_ACCESSIBILITY_AREAS: ReadonlyArray<HomeAccessibilityArea> = [
	{
		description: 'Every control works from the keyboard and shows one visible focus ring.',
		id: 'keyboard',
		title: 'Keyboard and focus',
	},
	{
		description:
			'Controls expose their role, name, and state, and fields tie descriptions and errors to the control.',
		id: 'screenReaders',
		title: 'Screen readers',
	},
	{
		description:
			'Themes fail to compile when text falls below 4.5:1 contrast or focus rings below 3:1.',
		id: 'contrast',
		title: 'Colour contrast',
	},
	{
		description:
			'Components drop movement under reduced motion and switch to system colours in forced colours mode.',
		id: 'preferences',
		title: 'Motion and preferences',
	},
];

/** The four facts the homepage shows, each beside a demonstration, in reading order. */
export const HOME_FACTS: ReadonlyArray<HomeFact> = [
	{
		description:
			'Luke UI builds on React Aria Components, which handle keyboard interaction, focus, and assistive technology support. Luke UI adds the component APIs, styling, focus rings, and the contrast checks every theme must pass.',
		id: 'accessibility',
		title: 'Accessibility',
	},
	{
		description:
			'TypeScript flags invalid prop values as you write. For this `Button`, set `prominence` to `low`, `standard` or `high`.',
		id: 'typeSafety',
		title: 'Type safety',
	},
	{
		description:
			'Write your own theme, or compose primitives when you need a different structure. Themes are checked for WCAG 2.2 AA contrast when they compile.',
		id: 'flexibility',
		link: { href: '/docs/authoring-a-theme', label: 'Authoring a theme' },
		title: 'Flexibility',
	},
	{
		description:
			'Import each component from its own path. Styles ship as static CSS, with no React provider to set up.',
		id: 'developerExperience',
		link: { href: '/playground', label: 'Open the playground' },
		title: 'Developer experience',
	},
];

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
		if (fact.id === 'accessibility') {
			for (const area of HOME_ACCESSIBILITY_AREAS)
				lines.push(`- ${area.title}: ${area.description}`);
			lines.push('');
		}
		if (fact.link) lines.push(`[${fact.link.label}](${fact.link.href})`, '');
	}
	lines.push(`## ${HOME_SECTIONS_TITLE}`, '', HOME_SECTIONS_INTRO, '');
	for (const section of HOME_SECTIONS) {
		lines.push(`- [${section.title}](${section.href}): ${section.description}`);
	}
	lines.push('');
	return lines.join('\n');
}
