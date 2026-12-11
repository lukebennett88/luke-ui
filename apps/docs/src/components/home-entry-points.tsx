import { Grid } from '@luke-ui/react/grid';
import { Heading, HeadingLevels } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { HOME_SECTIONS, HOME_SECTIONS_INTRO, HOME_SECTIONS_TITLE } from '../lib/home-content.js';
import { DocsLink } from './docs-link.js';
import { HOME_COLUMNS } from './home-columns.js';
import * as styles from './home-entry-points.css.js';

/** A short note beside a ruled list. Each entry is a whole-row link with a title and one line. */
export function HomeEntryPoints() {
	return (
		<HeadingLevels>
			<Grid aria-labelledby="entry-points-heading" elementType="section" {...HOME_COLUMNS}>
				<Stack gap="space.16" style={{ maxInlineSize: '28rem' }}>
					<Heading id="entry-points-heading" typography="heading3">
						{HOME_SECTIONS_TITLE}
					</Heading>
					<Text color="secondary" elementType="p" textWrap="pretty">
						{HOME_SECTIONS_INTRO}
					</Text>
				</Stack>
				<ul className={styles.list}>
					{HOME_SECTIONS.map((section) => (
						<li className={styles.item} key={section.href}>
							<DocsLink appearance="text" className={styles.entry} to={section.href}>
								<span className={styles.entryText}>
									<span className={styles.entryTitle}>{section.title}</span>
									<span className={styles.entryDescription}>{section.description}</span>
								</span>
								<Icon className={styles.entryIcon} name="arrowRight" size="small" />
							</DocsLink>
						</li>
					))}
				</ul>
			</Grid>
		</HeadingLevels>
	);
}
