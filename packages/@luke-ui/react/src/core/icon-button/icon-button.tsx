import type { JSX, ReactElement } from 'react';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { cx } from '../../shared/utils/utils.js';
import type { IconButtonPresentationProps } from '../action-presentation.js';
import { Icon } from '../icon/icon.js';
import type { IconName } from '../icon/icon.js';
import { PendingSpinner } from '../pending-spinner/pending-spinner.js';
import { pendingContent } from '../pending-spinner/styles.css.js';
import { Button } from '../primitives/button/button.js';
import type { ButtonProps as PrimitiveButtonProps } from '../primitives/button/button.js';
import { useControlSize } from '../sizing/control-size-context.js';
import { Tooltip } from '../tooltip/tooltip.js';
import type { RequiredAccessibleName } from '../types/accessible-name.js';
import type { DistributiveOmit } from '../types/distributive-omit.js';
import type { DocumentedPressProps } from '../types/documented-rac-props.js';
import type { Prettify } from '../types/prettify.js';
import { usePressAction } from '../use-press-action/use-press-action.js';
import type { PressAction } from '../use-press-action/use-press-action.js';
import { iconButtonRecipe, iconButtonReset } from './recipe.css.js';
import { iconOnlyIconWrapper } from './styles.css.js';

interface IconButtonBaseProps extends IconButtonPresentationProps {
	/** Icon name from the generated icon set, or a custom icon element such as a brand mark. */
	icon: IconName | ReactElement;
	/**
	 * Externally owned pending state. When true, the button ignores presses at once. Its spinner
	 * waits briefly before it appears, unless the button mounts pending, and then stays for a minimum
	 * time. Prefer `pressAction` for IconButton-owned operations.
	 * @default false
	 */
	isPending?: boolean;
	/**
	 * IconButton-owned operation run as a React Action. The button becomes pending automatically
	 * until the Action settles. `onPress` handles the interaction. `pressAction` performs the
	 * resulting operation.
	 */
	pressAction?: PressAction;
	/**
	 * Short text shown on hover and keyboard focus. It describes the button and does not name it. A
	 * disabled button shows none. Use `Tooltip` itself to choose where it appears.
	 */
	tooltip?: string;
}

type _IconButtonOmit = DistributiveOmit<
	PrimitiveButtonProps,
	| 'appearance'
	| 'aria-label'
	| 'aria-labelledby'
	| 'children'
	| 'inlineSize'
	| 'isPending'
	| 'prominence'
	| 'size'
	| 'tone'
	| keyof DocumentedPressProps
>;

type _IconButtonProps = _IconButtonOmit &
	IconButtonBaseProps &
	DocumentedPressProps &
	RequiredAccessibleName;

export type IconButtonProps = Prettify<_IconButtonProps>;

/** Button that renders only an icon. */
export function IconButton(props: IconButtonProps): JSX.Element {
	const {
		tone = 'neutral',
		prominence = 'standard',
		icon,
		isPending = false,
		onPress,
		pressAction,
		size: sizeProp,
		tooltip = '',
		...buttonProps
	} = props;
	const size = useControlSize(sizeProp);
	const {
		isPendingState,
		onPress: handlePress,
		showSpinner,
	} = usePressAction({ isPending, onPress, pressAction });

	return (
		<Tooltip content={tooltip}>
			{({ getTriggerProps }) => (
				<Button
					{...buttonProps}
					{...getTriggerProps(buttonProps)}
					appearance="button"
					className={composeRenderProps(props.className, (value) => {
						return cx(iconButtonReset, iconButtonRecipe({ className: value, size }));
					})}
					isPending={isPendingState}
					onPress={handlePress}
					prominence={prominence}
					size={size}
					tone={tone}
				>
					{showSpinner && <PendingSpinner />}
					<span
						aria-hidden
						className={cx(iconOnlyIconWrapper, pendingContent({ isPending: showSpinner }))}
					>
						{typeof icon === 'string' ? <Icon name={icon} /> : icon}
					</span>
				</Button>
			)}
		</Tooltip>
	);
}
