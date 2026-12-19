import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { Icon } from '@luke-ui/react/icon';
import { Link } from '@luke-ui/react/link';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Text } from '@luke-ui/react/text';
import type { ReactNode } from 'react';
import * as styles from './app-header.css.js';
import logo from './assets/squint-logo.png';
import { repository } from './config.js';

export function AppHeader({
	actions,
	children,
	reportTitle,
}: {
	actions?: ReactNode;
	children?: ReactNode;
	reportTitle?: ReactNode;
}) {
	const wordmark = (
		<Link href={window.location.pathname} prominence="low">
			{/* A block-level Lockup keeps the link free of a line box, so the wordmark centres in the bar. */}
			<Lockup gap="space.8" railAlignment="center">
				<LockupRail>
					{/* The name beside it says it all, so the logo is decoration. */}
					<img alt="" className={styles.logo} height={28} src={logo} width={28} />
				</LockupRail>
				<LockupBody>
					<Text color="primary" elementType="div" fontWeight="emphasis" typography="label">
						Squint
					</Text>
				</LockupBody>
			</Lockup>
		</Link>
	);

	return (
		<Box
			alignItems="center"
			backgroundColor="surface.subdued"
			className={styles.header}
			display="flex"
			elementType="header"
			gap="space.16"
			id="top-bar"
			insetBlockStart="0"
			justifyContent="space-between"
			paddingInline="space.16"
			position="sticky"
		>
			{reportTitle != null ? (
				<Lockup gap="space.12" minInlineSize="0" railAlignment="center">
					<LockupRail>
						<Cluster flexWrap="nowrap" gap="space.12">
							{wordmark}
							{children}
						</Cluster>
					</LockupRail>
					<LockupBody className={styles.reportTitle}>{reportTitle}</LockupBody>
				</Lockup>
			) : (
				<Box alignItems="center" display="flex" flexShrink="0" gap="space.12">
					{wordmark}
					{children}
				</Box>
			)}
			{actions === undefined ? (
				<Link
					appearance="button"
					endContent={<Icon name="externalLink" size="xsmall" />}
					href={`https://github.com/${repository}/pulls`}
					prominence="low"
					target="_blank"
				>
					{repository}
				</Link>
			) : (
				actions
			)}
		</Box>
	);
}
