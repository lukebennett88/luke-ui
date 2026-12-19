import { Box } from '@luke-ui/react/box';
import { Cluster } from '@luke-ui/react/cluster';
import { Code } from '@luke-ui/react/code';
import { Heading, HeadingLevels } from '@luke-ui/react/heading';
import { Kbd } from '@luke-ui/react/kbd';
import { Lockup, LockupBody, LockupRail } from '@luke-ui/react/lockup';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import type { ComponentType, ReactNode } from 'react';
import { HOME_ACCESSIBILITY_AREAS } from '../lib/home-content.js';
import type { HomeAccessibilityAreaId } from '../lib/home-content.js';
import { AdjustmentsIcon, ContrastIcon, KeyboardIcon, SpeakerIcon } from './docs-icons.js';
import * as styles from './home-facts.css.js';

/** The glyph and the small sample that set each area apart. Both are decorative. */
const areaDetails: Record<HomeAccessibilityAreaId, { detail: ReactNode; icon: ComponentType }> = {
	contrast: {
		detail: (
			<Box
				backgroundColor="surface.subdued"
				borderRadius="detail"
				paddingBlock="space.4"
				paddingInline="space.8"
			>
				<Cluster alignItems="center" gap="space.8">
					<Text fontWeight="emphasis" typography="label">
						Aa
					</Text>
					<Text fontVariantNumeric="tabular-nums" typography="label">
						4.5:1
					</Text>
				</Cluster>
			</Box>
		),
		icon: ContrastIcon,
	},
	keyboard: {
		detail: (
			<Cluster alignItems="center" gap="space.8">
				<Kbd>Tab</Kbd>
				{/* Separate keys wrap, where one `Shift + Tab` chip would overflow at 320px with 200% text. */}
				<Cluster alignItems="center" gap="space.4">
					<Kbd>Shift</Kbd>
					<Text typography="label">+</Text>
					<Kbd>Tab</Kbd>
				</Cluster>
			</Cluster>
		),
		icon: KeyboardIcon,
	},
	preferences: {
		detail: (
			<Text typography="label">
				<Code textWrap="pretty">prefers-reduced-motion</Code>
			</Text>
		),
		icon: AdjustmentsIcon,
	},
	screenReaders: {
		detail: (
			<Text typography="label">
				<Code textWrap="pretty">role="switch"</Code>
			</Text>
		),
		icon: SpeakerIcon,
	},
};

/**
 * The accessibility work Luke UI does, one row per area: a glyph, a heading, one sentence, and a
 * small sample that shows the area at a glance.
 */
export function HomeAccessibilityOverview() {
	return (
		<HeadingLevels>
			<Stack elementType="ul" listStyle="none" marginBlock="0" paddingInlineStart="0">
				{HOME_ACCESSIBILITY_AREAS.map((area) => {
					const { detail, icon: AreaIcon } = areaDetails[area.id];
					return (
						<Lockup className={styles.area} elementType="li" gap="space.12" key={area.id}>
							<LockupRail className={styles.areaIcon}>
								<AreaIcon />
							</LockupRail>
							<LockupBody>
								<Stack gap="space.12">
									<Heading fontWeight="emphasis" typography="body">
										{area.title}
									</Heading>
									<Text
										color="secondary"
										elementType="p"
										fontWeight="body"
										textWrap="pretty"
										typography="label"
									>
										{area.description}
									</Text>
									<div aria-hidden className={styles.areaDetail}>
										{detail}
									</div>
								</Stack>
							</LockupBody>
						</Lockup>
					);
				})}
			</Stack>
		</HeadingLevels>
	);
}
