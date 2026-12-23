import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { IconButton } from '@luke-ui/react/icon-button';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { HOME_INTRO, HOME_LINKS, HOME_TITLE, INSTALL_COMMAND } from '../lib/home-content.js';
import { useCopyButton } from '../lib/use-clipboard-feedback.js';
import { DocsLink } from './docs-link.js';
import * as styles from './home-hero.css.js';

/** Introduces Luke UI and offers the install command and links to the docs. */
export function HomeHero() {
	return (
		<Stack alignItems={{ bp640: 'center' }} gap="space.40">
			<Stack alignItems={{ bp640: 'center' }} gap="space.24">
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
				<Box style={{ maxInlineSize: '36rem' }}>
					<Text
						className={styles.intro}
						color="secondary"
						elementType="p"
						textAlign="center"
						textWrap="balance"
						typography="lead"
					>
						{HOME_INTRO}
					</Text>
				</Box>
			</Stack>
			<Stack alignItems={{ bp640: 'center' }} gap="space.16" inlineSize="100%">
				<Box inlineSize="100%" maxInlineSize={{ bp640: 'container.672' }}>
					<InstallCommand />
				</Box>
				<Cluster gap="space.12" justifyContent={{ bp640: 'center' }} maxInlineSize="100%">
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
				style={{ flexShrink: 0 }}
			/>
			<VisuallyHidden>
				<span aria-live="polite">
					{{ copied: 'Copied', error: 'Could not copy', idle: '' }[status]}
				</span>
			</VisuallyHidden>
		</div>
	);
}
