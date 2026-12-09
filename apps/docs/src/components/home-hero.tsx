import { Heading } from '@luke-ui/react/heading';
import { IconButton } from '@luke-ui/react/icon-button';
import { Text } from '@luke-ui/react/text';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { HOME_INTRO, HOME_LINKS, HOME_THEMES_NOTE, INSTALL_COMMAND } from '../lib/home-content.js';
import { useCopyButton } from '../lib/use-copy-button.js';
import { DocsLink } from './docs-link.js';
import * as styles from './home-hero.css.js';

/**
 * The top of the homepage: what Luke UI is, the one command that installs it, and the two places to
 * go next. The specimen sheet below it carries the rest of the pitch.
 */
export function HomeHero() {
	return (
		<div className={styles.hero}>
			<Heading className={styles.title} typography="display">
				One component set, two identities.
			</Heading>
			<Text className={styles.lead} color="secondary" elementType="p" typography="lead">
				{HOME_INTRO} {HOME_THEMES_NOTE}
			</Text>
			<InstallCommand />
			<div className={styles.actions}>
				<DocsLink appearance="button" prominence="high" to={HOME_LINKS.start}>
					Get started
				</DocsLink>
				<DocsLink appearance="button" prominence="standard" to={HOME_LINKS.components}>
					Browse components
				</DocsLink>
			</div>
		</div>
	);
}

/** The install command in one line, with a button that copies it. */
function InstallCommand() {
	const [status, copy] = useCopyButton(() => navigator.clipboard.writeText(INSTALL_COMMAND));

	return (
		<div className={styles.install}>
			<code className={styles.command}>{INSTALL_COMMAND}</code>
			<IconButton
				aria-label={status === 'copied' ? 'Copied' : 'Copy install command'}
				icon={status === 'copied' ? 'check' : 'copy'}
				onPress={copy}
				prominence="low"
				size="small"
			/>
			<VisuallyHidden>
				<span aria-live="polite">
					{{ copied: 'Copied', error: 'Could not copy', idle: '' }[status]}
				</span>
			</VisuallyHidden>
		</div>
	);
}
