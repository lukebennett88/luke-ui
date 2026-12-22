import { Heading } from '@luke-ui/react/heading';

export function AccountHeading() {
	return (
		<Heading renderRoot={(domProps, { element: HeadingTag }) => <HeadingTag {...domProps} />}>
			Account settings
		</Heading>
	);
}
