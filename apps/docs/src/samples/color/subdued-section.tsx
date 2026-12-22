import { vars } from '@luke-ui/react/theme';
import type { PropsWithChildren } from 'react';

export function SubduedSection({ children }: PropsWithChildren) {
	return (
		<section
			style={{
				backgroundColor: vars.color.background.surface.subdued,
				borderColor: vars.color.border.decorative,
				color: vars.color.foreground.primary,
			}}
		>
			{children}
		</section>
	);
}
