import { Text } from '@luke-ui/react/text';
import type { TextElementProps } from '@luke-ui/react/text';

export function Caption(props: Omit<TextElementProps, 'typography'>) {
	return <Text {...props} typography="caption" />;
}
