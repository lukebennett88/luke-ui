import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { Icon, createIcon } from '@luke-ui/react/icon';
import { Kbd } from '@luke-ui/react/kbd';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useEffect, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import type { Capture } from '../report/schema.js';
import { CaptureStateMark, captureStateLabel } from './capture-state.js';
import * as styles from './contents.css.js';
import { captureLabel } from './examples.js';
import type { CaptureGroup } from './examples.js';
import { STATUS_FILTERS, STATUS_LABELS } from './review-params.js';
import type { StatusFilter } from './review-params.js';
import type { SeenState } from './seen-store.js';

export const ContentsIcon = createIcon({
	path: (
		<path
			d="M3 5h18v14H3zm6 0v14"
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth={1.5}
		/>
	),
});

const OverviewIcon = createIcon({
	path: (
		<path
			d="M4 4h7v7H4zm9 0h7v4h-7zm0 6h7v10h-7zM4 13h7v7H4z"
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth={1.5}
		/>
	),
});

const KeyboardIcon = createIcon({
	path: (
		<path
			d="M3 6h18v12H3zm3 4h1m3 0h1m3 0h1m3 0h0M6 14h1m3 0h7"
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth={1.5}
		/>
	),
});

const STATUS_ITEMS = STATUS_FILTERS.map((id) => ({
	id,
	label: id === 'all' ? 'All statuses' : STATUS_LABELS[id],
}));

type ContentsProps = {
	currentId: string | undefined;
	groups: ReadonlyArray<CaptureGroup>;
	hrefForCapture: (capture: Capture) => string;
	isFlagged: (capture: Capture) => boolean;
	onFilters: () => void;
	onOpen: (capture: Capture) => void;
	onOverview: () => void;
	onShortcuts: () => void;
	overviewHref: string;
	stateOf: (capture: Capture) => SeenState;
	total: number;
};

export function Contents(props: ContentsProps) {
	const {
		currentId,
		groups,
		hrefForCapture,
		isFlagged,
		onFilters,
		onOpen,
		onOverview,
		onShortcuts,
		overviewHref,
		stateOf,
		total,
	} = props;
	const current = useRef<HTMLAnchorElement>(null);

	useEffect(() => {
		current.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
	}, [currentId]);

	return (
		<nav aria-label="Review contents" className={styles.contents}>
			<div className={styles.list}>
				<ContentsLink
					current={currentId === undefined}
					href={overviewHref}
					onFollow={onOverview}
					overview
				>
					<OverviewIcon size="small" />
					<strong>Overview</strong>
					<span className={styles.overviewCount}>{total}</span>
				</ContentsLink>
				{groups.map(({ captures, id, label }) => (
					<div className={styles.group} key={id}>
						<div className={styles.groupHeading}>
							<span>{label}</span>
							<span
								aria-label={`${captures.filter((capture) => stateOf(capture) === 'seen' || isFlagged(capture)).length} of ${captures.length} reviewed`}
							>
								{
									captures.filter((capture) => stateOf(capture) === 'seen' || isFlagged(capture))
										.length
								}
								/{captures.length}
							</span>
						</div>
						<ul aria-label={label} className={styles.groupItems}>
							{captures.map((capture) => (
								<li key={capture.id}>
									<ContentsLink
										current={currentId === capture.id}
										href={hrefForCapture(capture)}
										onFollow={() => onOpen(capture)}
										currentRef={currentId === capture.id ? current : undefined}
									>
										<CaptureStateMark isFlagged={isFlagged(capture)} state={stateOf(capture)} />
										<span>{captureLabel(capture)}</span>
										<VisuallyHidden>{`, ${captureStateLabel(stateOf(capture), isFlagged(capture))}`}</VisuallyHidden>
									</ContentsLink>
								</li>
							))}
						</ul>
					</div>
				))}
			</div>
			<div className={styles.footer}>
				<Button
					className={styles.footerAction}
					endContent={<Kbd aria-hidden>/</Kbd>}
					onPress={onFilters}
					prominence="low"
					size="small"
					startContent={<Icon name="search" size="small" />}
				>
					Filter captures
				</Button>
				<Button
					aria-keyshortcuts="?"
					className={styles.footerAction}
					endContent={<Kbd aria-hidden>?</Kbd>}
					onPress={onShortcuts}
					prominence="low"
					size="small"
					startContent={<KeyboardIcon size="small" />}
				>
					Keyboard shortcuts
				</Button>
			</div>
		</nav>
	);
}

function ContentsLink({
	children,
	current,
	currentRef,
	href,
	onFollow,
	overview = false,
}: {
	children: ReactNode;
	current: boolean;
	currentRef?: React.Ref<HTMLAnchorElement>;
	href: string;
	onFollow: () => void;
	overview?: boolean;
}) {
	function follow(event: MouseEvent<HTMLAnchorElement>) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		onFollow();
	}
	return (
		<a
			aria-current={current ? 'page' : undefined}
			className={styles.item}
			data-overview={overview || undefined}
			href={href}
			onClick={follow}
			ref={currentRef}
		>
			{children}
		</a>
	);
}

export function ReviewFilters({
	hideViewed,
	onHideViewed,
	onQuery,
	onStatus,
	query,
	status,
}: {
	hideViewed: boolean;
	onHideViewed: (value: boolean) => void;
	onQuery: (value: string) => void;
	onStatus: (value: StatusFilter) => void;
	query: string;
	status: StatusFilter;
}) {
	return (
		<Stack gap="space.12">
			<TextInputField
				label="Search captures"
				onChange={onQuery}
				prefix={<Icon name="search" size="small" />}
				type="search"
				value={query}
			/>
			<SelectField
				items={STATUS_ITEMS}
				label="Status"
				onChange={(value) => onStatus(STATUS_FILTERS.find((id) => id === value) ?? 'all')}
				value={status}
			>
				{(item) => <SelectItem id={item.id}>{item.label}</SelectItem>}
			</SelectField>
			<CheckboxField isSelected={hideViewed} label="Hide reviewed" onChange={onHideViewed} />
		</Stack>
	);
}
