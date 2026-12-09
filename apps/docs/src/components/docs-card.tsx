import { Box } from '@luke-ui/react/box';
import { Heading } from '@luke-ui/react/heading';
import { Link } from '@luke-ui/react/link';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { cx } from '@luke-ui/react/utils';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import type { ReactNode } from 'react';
import * as styles from './docs-card.css.js';
import { DocsLink } from './docs-link.js';

const EXTERNAL_HREF_PATTERN = /^(?:\w+:|\/\/)/;

interface DocsCardLinkProps {
	align?: 'end' | 'start';
	children: ReactNode;
	href: string;
}

/** Bordered whole-surface link shared by the components index, MDX cards, and the pager. */
export function DocsCardLink({ align = 'start', children, href }: DocsCardLinkProps) {
	const isExternal = EXTERNAL_HREF_PATTERN.test(href);

	return (
		<Box
			blockSize="100%"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			className={cx(styles.cardLink, align === 'end' && styles.cardLinkAlignEnd)}
			minInlineSize="0"
			padding="space.16"
			renderRoot={(domProps) => {
				if (isExternal) {
					return (
						<Link
							{...domProps}
							appearance="text"
							href={href}
							rel="noreferrer noopener"
							target="_blank"
						/>
					);
				}

				const { hash, path } = splitHash(href);
				return <DocsLink {...domProps} appearance="text" hash={hash} to={path} />;
			}}
		>
			{children}
			{isExternal ? <VisuallyHidden> (opens in a new tab)</VisuallyHidden> : null}
		</Box>
	);
}

interface DocsCardProps {
	description: ReactNode;
	href: string;
	/**
	 * A miniature of the thing the card links to. It is decoration: the card names the target, so
	 * the preview is inert and hidden from assistive technology.
	 */
	preview?: ReactNode;
	title: ReactNode;
}

/**
 * Title + description card used by the components index and MDX Continue learning links.
 * The title is a heading so topic cards join the document outline; callers nest
 * `HeadingLevels` so the level sits under the section heading (usually h3 under an h2).
 */
export function DocsCard({ description, href, preview, title }: DocsCardProps) {
	const text = (
		<Stack gap="space.12">
			<Heading fontWeight="label" typography="label">
				{title}
			</Heading>
			<Text color="secondary" elementType="div" fontWeight="body" typography="label">
				{description}
			</Text>
		</Stack>
	);

	if (preview == null) return <DocsCardLink href={href}>{text}</DocsCardLink>;

	return <DocsPreviewCard description={description} href={href} preview={preview} title={title} />;
}

/**
 * A card with a miniature above its text. The miniature holds real controls, which cannot sit
 * inside an anchor, so the title is the link and stretches over the whole card instead.
 */
function DocsPreviewCard({ description, href, preview, title }: Required<DocsCardProps>) {
	const { hash, path } = splitHash(href);

	return (
		<Box
			backgroundColor="surface.base"
			blockSize="100%"
			borderColor="decorative"
			borderRadius="surface"
			borderStyle="solid"
			borderWidth="thin"
			className={styles.previewCard}
			display="flex"
			flexDirection="column"
			minInlineSize="0"
			position="relative"
		>
			<Box
				alignItems="center"
				aria-hidden
				backgroundColor="surface.subdued"
				className={styles.preview}
				display="flex"
				flexGrow="0"
				flexShrink="0"
				inert
				justifyContent="center"
				overflow="hidden"
				padding="space.16"
				position="relative"
			>
				{preview}
			</Box>
			<Stack flexGrow="1" gap="space.12" padding="space.16">
				<Heading fontWeight="label" typography="label">
					<DocsLink appearance="text" className={styles.stretchedLink} hash={hash} to={path}>
						{title}
					</DocsLink>
				</Heading>
				<Text color="secondary" elementType="div" fontWeight="body" typography="label">
					{description}
				</Text>
			</Stack>
		</Box>
	);
}

function splitHash(href: string) {
	const hashIndex = href.indexOf('#');
	if (hashIndex === -1) return { hash: undefined, path: href };
	return { hash: href.slice(hashIndex + 1) || undefined, path: href.slice(0, hashIndex) };
}
