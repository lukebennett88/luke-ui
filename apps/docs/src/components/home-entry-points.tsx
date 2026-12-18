import { Grid } from '@luke-ui/react/grid';
import { Heading, HeadingLevels } from '@luke-ui/react/heading';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { HOME_SECTIONS, HOME_SECTIONS_INTRO, HOME_SECTIONS_TITLE } from '../lib/home-content.js';
import { DocsCard } from './docs-card.js';
import { heading } from './home-facts.css.js';

/** The docs sections as the site's own cards, in the grid the components index uses. */
export function HomeEntryPoints() {
	return (
		<HeadingLevels>
			<Stack aria-labelledby="entry-points-heading" elementType="section" gap="space.32">
				<Stack gap="space.24" maxInlineSize="container.448">
					<Heading className={heading} id="entry-points-heading" typography="heading2">
						{HOME_SECTIONS_TITLE}
					</Heading>
					<Text color="secondary" elementType="p" textWrap="pretty">
						{HOME_SECTIONS_INTRO}
					</Text>
				</Stack>
				<HeadingLevels>
					<Grid columns={{ initial: 1, bp768: 2, bp1024: 3 }} gap="space.16">
						{HOME_SECTIONS.map((section) => (
							<DocsCard
								description={section.description}
								href={section.href}
								key={section.href}
								title={section.title}
							/>
						))}
					</Grid>
				</HeadingLevels>
			</Stack>
		</HeadingLevels>
	);
}
