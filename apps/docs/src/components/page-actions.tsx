import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { Link } from '@luke-ui/react/link';
import { Text } from '@luke-ui/react/text';
import { vars } from '@luke-ui/react/theme';
import type { ReactNode } from 'react';
import { MenuTrigger, Menu, MenuItem } from 'react-aria-components/Menu';
import { Popover } from 'react-aria-components/Popover';
import { useCopyButton } from '../lib/use-clipboard-feedback.js';
import * as menuStyles from './action-menu.css.js';
import { CodeBlockIcon } from './docs-icons.js';
import { GithubMark } from './github-mark.js';
import * as styles from './page-actions.css.js';
import { ReactAriaMark } from './react-aria-mark.js';

type PageActionsMode = 'all' | 'edit';

interface PageActionsProps {
	githubUrl: string;
	markdownUrl: string;
	mode?: PageActionsMode;
	reactAriaUrl: string | null;
	sourceUrl: string | null;
}

/**
 * Links to the React Aria guide and the source, then a Page menu for this page's Markdown. Built
 * here because `ViewOptionsPopover` adds unwanted AI links and cannot show React Aria or source
 * links.
 */
export function PageActions({
	githubUrl,
	markdownUrl,
	mode = 'all',
	reactAriaUrl,
	sourceUrl,
}: PageActionsProps) {
	const showAllActions = mode === 'all';

	return (
		<div className={styles.row}>
			{showAllActions && reactAriaUrl ? (
				<PageActionLink
					href={reactAriaUrl}
					icon={
						<Box
							flexShrink="0"
							renderRoot={({ className, style }) => (
								<ReactAriaMark className={className} style={style} />
							)}
							style={{ blockSize: vars.space['16'], inlineSize: vars.space['16'] }}
						/>
					}
					label="React Aria"
				/>
			) : null}
			{showAllActions && sourceUrl ? (
				<PageActionLink href={sourceUrl} icon={<GithubMark />} label="Source" />
			) : null}
			{showAllActions ? (
				<PageMenu githubUrl={githubUrl} markdownUrl={markdownUrl} />
			) : (
				<PageActionLink href={githubUrl} icon={<GithubMark />} label="Edit on GitHub" />
			)}
		</div>
	);
}

function PageActionLink({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
	return (
		<Link
			appearance="button"
			href={href}
			prominence="low"
			rel="noreferrer noopener"
			size="small"
			startContent={icon}
			target="_blank"
		>
			{label}
		</Link>
	);
}

function PageMenu({ githubUrl, markdownUrl }: { githubUrl: string; markdownUrl: string }) {
	const [status, onCopy] = useCopyButton(async () => {
		const res = await fetch(markdownUrl);
		if (!res.ok) throw new Error(`Failed to fetch ${markdownUrl}: ${res.status}`);
		const text = await res.text();
		await navigator.clipboard.writeText(text);
	});

	const feedback = { idle: '', copied: 'Copied', error: 'Could not copy Markdown' }[status];

	return (
		<>
			<MenuTrigger>
				<Button endContent={<Icon name="chevronDown" />} prominence="low" size="small">
					Page
				</Button>
				<Popover className={menuStyles.popover} placement="bottom start">
					<Menu aria-label="Page actions" className={menuStyles.menu}>
						<MenuItem
							className={menuStyles.item}
							id="copy-markdown"
							onAction={onCopy}
							textValue="Copy Markdown"
						>
							<Icon name="copy" />
							Copy Markdown
						</MenuItem>
						<MenuItem
							className={menuStyles.item}
							href={markdownUrl}
							id="view-markdown"
							rel="noreferrer noopener"
							target="_blank"
							textValue="View as Markdown"
						>
							<CodeBlockIcon />
							View as Markdown
						</MenuItem>
						<MenuItem
							className={menuStyles.item}
							href={githubUrl}
							id="edit-on-github"
							rel="noreferrer noopener"
							target="_blank"
							textValue="Edit on GitHub"
						>
							<GithubMark />
							Edit on GitHub
						</MenuItem>
					</Menu>
				</Popover>
			</MenuTrigger>
			{/* The menu closes on select, so this live region carries the copy result. */}
			<Text
				className={styles.status}
				color={status === 'error' ? 'danger' : 'secondary'}
				role="status"
				typography="caption"
			>
				{feedback}
			</Text>
		</>
	);
}
