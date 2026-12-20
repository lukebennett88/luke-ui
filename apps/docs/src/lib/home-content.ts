/** The homepage copy, shared by the page and its `/index.md` twin. */

export const HOME_TITLE = 'React components built on React Aria';

/** The homepage lead, also used as the page description and the `/llms.txt` summary. */
export const HOME_INTRO =
	'Luke UI is a React design system with a focus on accessibility, type safety, flexibility, and developer experience.';

export const INSTALL_COMMAND =
	'pnpm add @luke-ui/react @luke-ui/theme-tactile react-aria-components';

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

/** The four areas in the accessibility overview. */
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
			'Luke UI uses React Aria Components for keyboard interaction, focus management and support for assistive technology. It adds visible focus rings and checks colour contrast when you build a theme.',
		id: 'accessibility',
		title: 'Accessibility',
	},
	{
		description:
			'A `Button` accepts `low`, `standard` or `high` for `prominence`. TypeScript catches `loud` before you run the code.',
		id: 'typeSafety',
		title: 'Type safety',
	},
	{
		description:
			'Switch between Tactile and Paper without changing your components, or write your own theme.',
		id: 'flexibility',
		link: { href: '/docs/authoring-a-theme', label: 'Authoring a theme' },
		title: 'Themes',
	},
	{
		description:
			'Import each component from its own path. Styles ship as static CSS, with no React provider to set up.',
		id: 'developerExperience',
		link: { href: '/playground', label: 'Edit this example in the playground' },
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
		description: 'Style components with props and build custom UI with semantic tokens.',
		href: '/docs/styling',
		title: 'Styling',
	},
	{
		description: 'Choose a theme, then follow the system colour mode or set one yourself.',
		href: '/docs/theming',
		title: 'Theming',
	},
	{
		description: 'Build an accessible form from Form and the field components.',
		href: '/docs/forms',
		title: 'Forms',
	},
	{
		description: 'Find a component, try its examples and look up its props.',
		href: HOME_LINKS.components.href,
		title: 'Components',
	},
	{
		description: 'Edit JSX with autocomplete and see the result in a live preview.',
		href: '/playground',
		title: 'Playground',
	},
];

/** Renders a Markdown version of the homepage. */
export function homeMarkdown(playgroundHash: string): string {
	const lines = [`# ${HOME_TITLE}`, '', HOME_INTRO, '', '```sh', INSTALL_COMMAND, '```', ''];
	for (const fact of HOME_FACTS) {
		lines.push(`## ${fact.title}`, '', fact.description, '');
		if (fact.id === 'accessibility') {
			for (const area of HOME_ACCESSIBILITY_AREAS)
				lines.push(`- ${area.title}: ${area.description}`);
			lines.push('');
		}
		if (fact.link) {
			const hash = fact.id === 'developerExperience' ? `#${playgroundHash}` : '';
			lines.push(`[${fact.link.label}](${fact.link.href}${hash})`, '');
		}
	}
	lines.push(`## ${HOME_SECTIONS_TITLE}`, '', HOME_SECTIONS_INTRO, '');
	for (const section of HOME_SECTIONS) {
		lines.push(`- [${section.title}](${section.href}): ${section.description}`);
	}
	lines.push('');
	return lines.join('\n');
}
