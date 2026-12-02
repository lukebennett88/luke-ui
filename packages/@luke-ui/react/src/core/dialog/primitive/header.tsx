import type { JSX } from 'react';
import { Heading } from '../../heading/heading.js';
import { IconButton } from '../../icon-button/icon-button.js';
import { Lockup, LockupBody, LockupRail } from '../../lockup/lockup.js';
import { Stack } from '../../stack/stack.js';
import { Text } from '../../text/text.js';
import type { Prettify } from '../../types/prettify.js';
import { dialogCloseButtonRail } from './styles.css.js';

interface _DialogHeaderProps {
	/**
	 * A short sentence below the title that describes the dialog to assistive technology. Put longer
	 * or structured content, such as several paragraphs or a list, after the header, where it is not
	 * announced as the description.
	 */
	description?: string;
	/**
	 * Whether the close button is disabled, such as while an action in the dialog is pending. Leave
	 * it unset to take `isDisabled` from the dialog's close slot, which a pending `Dialog` disables.
	 */
	isCloseButtonDisabled?: boolean;
	/**
	 * Whether to show a close button at the inline end of the title. It closes the dialog like a
	 * `Button` with `slot="close"`.
	 * @default false
	 */
	showCloseButton?: boolean;
	/** The visible heading that names the dialog. */
	title: string;
}

/** Props for `DialogHeader`. */
export type DialogHeaderProps = Prettify<_DialogHeaderProps>;

/**
 * The title, optional description, and optional close button at the top of a `DialogContent`. The
 * title names the dialog and the description describes it.
 */
export function DialogHeader(props: DialogHeaderProps): JSX.Element {
	// No default for `isCloseButtonDisabled`: an explicit `false` would win over a disabled close slot.
	const { description, isCloseButtonDisabled, showCloseButton = false, title } = props;

	return (
		<Stack gap="space.16">
			{/* Lockup centres the close button on the title's first line, measured with the typography
				it inherits, so its root renders as Text with the title's typography. The rail
				overhangs the padding so the button does not move the title. */}
			<Lockup
				gap="space.16"
				renderRoot={(domProps) => (
					<Text {...domProps} elementType="div" shouldDisableTrim typography="heading3" />
				)}
			>
				<LockupBody
					renderRoot={(domProps) => (
						<Heading {...domProps} level={2} slot="title" typography="heading3" />
					)}
				>
					{title}
				</LockupBody>
				{showCloseButton ? (
					<LockupRail className={dialogCloseButtonRail}>
						<IconButton
							aria-label="Close"
							icon="close"
							isDisabled={isCloseButtonDisabled}
							prominence="low"
							size="small"
							slot="close"
						/>
					</LockupRail>
				) : null}
			</Lockup>
			{description ? (
				<Text color="secondary" elementType="p" slot="description">
					{description}
				</Text>
			) : null}
		</Stack>
	);
}
