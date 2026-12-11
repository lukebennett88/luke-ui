import { Cluster } from '@luke-ui/react/cluster';
import { Grid } from '@luke-ui/react/grid';
import { Heading } from '@luke-ui/react/heading';
import { IconButton } from '@luke-ui/react/icon-button';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { HOME_INTRO, HOME_LINKS, HOME_TITLE, INSTALL_COMMAND } from '../lib/home-content.js';
import { useCopyButton } from '../lib/use-copy-button.js';
import { DocsLink } from './docs-link.js';
import * as styles from './home-hero.css.js';

/** The top of the homepage: what Luke UI is, the command that installs it, and two places to go. */
export function HomeHero() {
	return (
		<Grid
			alignItems="end"
			columns={{ initial: 1, bp1280: 'minmax(0, 1fr) minmax(0, 34rem)' }}
			gap={{ initial: 'space.32', bp1280: 'space.64' }}
		>
			<Stack gap="space.24">
				<Heading className={styles.title} textWrap="balance" typography="heading1">
					{HOME_TITLE}
				</Heading>
				<Text color="secondary" elementType="p" textWrap="pretty" typography="lead">
					{HOME_INTRO}
				</Text>
			</Stack>
			<Stack gap="space.16">
				<InstallCommand />
				<Cluster gap="space.12">
					<DocsLink appearance="button" prominence="high" to={HOME_LINKS.start}>
						Get started
					</DocsLink>
					<DocsLink appearance="button" prominence="standard" to={HOME_LINKS.components}>
						Browse components
					</DocsLink>
				</Cluster>
			</Stack>
		</Grid>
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
