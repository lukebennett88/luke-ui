/** The homepage copy, shared by the page and its `/index.md` twin. */

/** The homepage lead sentence, also used as the `/llms.txt` summary. */
export const HOME_INTRO = 'Luke UI is a React design system built on React Aria Components.';

/** The line after the intro, which says what the two bundled themes are for. */
export const HOME_THEMES_NOTE =
	'Its two themes, Tactile and Paper, restyle every component in light and dark without changing how any of them behave.';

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
		description: 'Apply a bundled theme, choose colour modes, or author your own.',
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
		description: 'Edit an example and preview it in either theme.',
		href: '/playground',
		title: 'Playground',
	},
];

/** Renders a short Markdown summary of the homepage. */
export function homeMarkdown(): string {
	return [
		'# Luke UI',
		'',
		HOME_INTRO,
		'',
		HOME_THEMES_NOTE,
		'',
		'```sh',
		INSTALL_COMMAND,
		'```',
		'',
		...HOME_SECTIONS.map(
			(section) => `- [${section.title}](${section.href}): ${section.description}`,
		),
		'',
	].join('\n');
}
