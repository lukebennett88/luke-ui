import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { IconButton } from '@luke-ui/react/icon-button';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { HOME_INTRO, HOME_LINKS, HOME_TITLE, INSTALL_COMMAND } from '../lib/home-content.js';
import { useCopyButton } from '../lib/use-copy-button.js';
import { DocsLink } from './docs-link.js';
import * as styles from './home-hero.css.js';

/**
 * The top of the homepage, centred: what Luke UI is, the command that installs it, and two places to
 * go. The lead and the command share one width, so the hero reads as a single column.
 */
export function HomeHero() {
	return (
		<Stack alignItems="center" gap="space.40">
			<Stack alignItems="center" gap="space.24">
				<Box maxInlineSize="container.896">
					<Heading
						className={styles.title}
						textAlign="center"
						textWrap="balance"
						typography="heading1"
					>
						{HOME_TITLE}
					</Heading>
				</Box>
				<Box maxInlineSize="container.448">
					<Text
						color="secondary"
						elementType="p"
						textAlign="center"
						textWrap="pretty"
						typography="lead"
					>
						{HOME_INTRO}
					</Text>
				</Box>
			</Stack>
			<Stack alignItems="center" gap="space.16" inlineSize="100%">
				<Box inlineSize="100%" maxInlineSize="container.448">
					<InstallCommand />
				</Box>
				<Cluster gap="space.12" justifyContent="center" maxInlineSize="100%">
					<DocsLink appearance="button" prominence="high" to={HOME_LINKS.start.href}>
						{HOME_LINKS.start.label}
					</DocsLink>
					<DocsLink appearance="button" prominence="standard" to={HOME_LINKS.components.href}>
						{HOME_LINKS.components.label}
					</DocsLink>
				</Cluster>
			</Stack>
		</Stack>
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
				prominence="standard"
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
