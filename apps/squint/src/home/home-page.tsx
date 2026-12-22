import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Heading } from '@luke-ui/react/heading';
import { Link } from '@luke-ui/react/link';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { AppHeader } from '../app-header.js';
import { isLocalSourceAvailable } from '../config.js';
import * as styles from '../review/review.css.js';

/** Shown when the URL names no report: what Squint is, and a way to open a report. */
export function HomePage() {
	return (
		<Box backgroundColor="surface.subdued" className={styles.app}>
			<title>Squint</title>
			<AppHeader />
			<Box backgroundColor="surface.base" className={styles.messagePanel} elementType="main">
				<Stack
					className={styles.message}
					gap={{ initial: 'space.32', bp768: 'space.40' }}
					paddingBlock={{ initial: 'space.40', bp768: 'space.64' }}
					paddingInline={{ initial: 'space.16', bp768: 'space.32' }}
				>
					<Stack gap="space.16">
						<Heading level={1} typography="heading2">
							Open a visual report
						</Heading>
						<Text color="secondary" elementType="p">
							Squint shows how a pull request’s screenshots differ from main. When any screenshot
							differs, a comment on the pull request links to the report.
						</Text>
					</Stack>
					{/* A plain GET form, so submitting it opens `?pr=<number>`. */}
					<Stack
						alignItems="start"
						gap="space.16"
						renderRoot={({ children, ...domProps }) => <form {...domProps}>{children}</form>}
					>
						<TextInputField
							inputMode="numeric"
							isRequired
							label="Pull request number"
							name="pr"
							pattern="[1-9][0-9]{0,8}"
						/>
						<Button prominence="high" type="submit">
							Open report
						</Button>
					</Stack>
					{isLocalSourceAvailable ? (
						<Text elementType="p">
							<Link href="?source=local">Open the local comparison</Link>
						</Text>
					) : null}
				</Stack>
			</Box>
		</Box>
	);
}
