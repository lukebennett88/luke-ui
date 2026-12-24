import { buttonRecipe } from '@luke-ui/react/button';
import { Icon } from '@luke-ui/react/icon';
import { ToggleButton } from 'react-aria-components/ToggleButton';

export function FollowToggle() {
	return (
		<ToggleButton
			className={({ isSelected }) =>
				buttonRecipe({
					className: 'follow-toggle',
					prominence: isSelected ? 'high' : 'standard',
					size: 'small',
				})
			}
		>
			{({ isSelected }) => (
				<>
					<Icon name={isSelected ? 'check' : 'add'} />
					Follow
				</>
			)}
		</ToggleButton>
	);
}
