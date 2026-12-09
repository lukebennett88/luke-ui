import { Heading, HeadingLevels } from '@luke-ui/react/heading';
import { Icon } from '@luke-ui/react/icon';
import { Text } from '@luke-ui/react/text';
import { HOME_SECTIONS } from '../lib/home-content.js';
import { DocsLink } from './docs-link.js';
import * as styles from './home-entry-points.css.js';

/**
 * Where to go next. A short note on the left and a ruled list on the right: each entry is a whole
 * row to press, with its title and one line of what it covers.
 */
export function HomeEntryPoints() {
	return (
		<HeadingLevels>
			<section aria-labelledby="entry-points-heading" className={styles.section}>
				<div className={styles.intro}>
					<Heading id="entry-points-heading" typography="heading2">
						Read the docs
					</Heading>
					<Text color="secondary" elementType="p" style={{ textWrap: 'pretty' }}>
						Install a theme and render a component first. Each component page has runnable examples
						you can open in the playground.
					</Text>
				</div>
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
			</section>
		</HeadingLevels>
	);
}
