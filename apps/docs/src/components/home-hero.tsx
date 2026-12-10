import { Heading } from '@luke-ui/react/heading';
import { IconButton } from '@luke-ui/react/icon-button';
import { Text } from '@luke-ui/react/text';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { HOME_INTRO, HOME_LINKS, HOME_PITCH, INSTALL_COMMAND } from '../lib/home-content.js';
import { useCopyButton } from '../lib/use-copy-button.js';
import { DocsLink } from './docs-link.js';
import * as styles from './home-hero.css.js';

/** The top of the homepage: what Luke UI is, the command that installs it, and two places to go. */
export function HomeHero() {
	return (
		<div className={styles.hero}>
			<Heading className={styles.title} typography="display">
				Accessible React components, themed however you like
			</Heading>
			<Text className={styles.lead} color="secondary" elementType="p" typography="lead">
				{HOME_INTRO} {HOME_PITCH}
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
