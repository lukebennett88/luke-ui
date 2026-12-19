import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { CheckboxField } from '@luke-ui/react/checkbox-field';
import { Cluster } from '@luke-ui/react/cluster';
import { Heading } from '@luke-ui/react/heading';
import { Icon, createIcon } from '@luke-ui/react/icon';
import { IconButton } from '@luke-ui/react/icon-button';
import { Kbd } from '@luke-ui/react/kbd';
import { SelectField, SelectItem } from '@luke-ui/react/select-field';
import { Stack } from '@luke-ui/react/stack';
import { Text } from '@luke-ui/react/text';
import { TextInputField } from '@luke-ui/react/text-input-field';
import { cx } from '@luke-ui/react/utils';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { useEffect, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import type { Capture } from '../report/schema.js';
import { CaptureStateMark, FlagIcon, captureStateLabel } from './capture-state.js';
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
	children?: ReactNode;
	currentId: string | undefined;
	groups: ReadonlyArray<CaptureGroup>;
	hrefForCapture: (capture: Capture) => string;
	isFlagged: (capture: Capture) => boolean;
	onClose?: () => void;
	onOpen: (capture: Capture) => void;
	onOverview: () => void;
	onShortcuts: () => void;
	overviewHref: string;
	stateOf: (capture: Capture) => SeenState;
	total: number;
};

export function Contents(props: ContentsProps) {
	const {
		children,
		currentId,
		groups,
		hrefForCapture,
		isFlagged,
		onClose,
		onOpen,
		onOverview,
		onShortcuts,
		overviewHref,
		stateOf,
		total,
	} = props;
	const current = useRef<HTMLAnchorElement>(null);
	const list = useRef<HTMLElement>(null);
	const flagged = groups.flatMap((group) =>
		group.captures.filter(isFlagged).map((capture) => ({ capture, group: group.label })),
	);

	useEffect(() => {
		const item = current.current;
		const container = list.current;
		if (!item || !container) return;
		const itemRect = item.getBoundingClientRect();
		const listRect = container.getBoundingClientRect();
		if (itemRect.top < listRect.top) container.scrollTop += itemRect.top - listRect.top;
		else if (itemRect.bottom > listRect.bottom)
			container.scrollTop += itemRect.bottom - listRect.bottom;
	}, [currentId]);

	return (
		<Box
			aria-label="Review contents"
			blockSize="100%"
			display="flex"
			elementType="nav"
			flexDirection="column"
			minBlockSize="0"
			paddingBlockEnd="space.12"
			paddingBlockStart="space.16"
			paddingInline="space.8"
		>
			<Stack gap="space.12" paddingInline="space.4">
				<Cluster justifyContent="space-between">
					<Heading level={2} typography="body">
						Contents
					</Heading>
					{onClose ? (
						<IconButton
							aria-label="Close contents"
							icon="close"
							onPress={onClose}
							prominence="low"
							size="small"
						/>
					) : null}
				</Cluster>
				<ContentsLink current={currentId === undefined} href={overviewHref} onFollow={onOverview}>
					<OverviewIcon size="small" />
					<strong>Overview</strong>
					<Text
						className={styles.overviewCount}
						fontVariantNumeric="tabular-nums"
						typography="caption"
					>
						{total}
					</Text>
				</ContentsLink>
				{children}
			</Stack>
			<Box
				className={styles.list}
				flexBasis="0"
				flexGrow="1"
				minBlockSize="0"
				overflow="auto"
				overscrollBehavior="contain"
				paddingBlockEnd="space.24"
				paddingInline="space.4"
				position="relative"
				ref={list}
			>
				{flagged.length > 0 ? (
					<Box marginBlockStart="space.8">
						<GroupHeading>Flagged</GroupHeading>
						<GroupItems aria-label="Flagged">
							{flagged.map(({ capture, group }) => (
								<li key={capture.id}>
									<ContentsLink
										current={false}
										href={hrefForCapture(capture)}
										onFollow={() => onOpen(capture)}
									>
										<FlagIcon size="small" />
										<span>{`${group} · ${captureLabel(capture)}`}</span>
									</ContentsLink>
								</li>
							))}
						</GroupItems>
					</Box>
				) : null}
				{groups.length === 0 ? (
					<Box padding="space.8" role="status">
						<Text color="secondary" typography="label">
							No captures match the filter.
						</Text>
					</Box>
				) : null}
				{groups.map(({ captures, id, label }) => (
					<Box key={id} marginBlockStart="space.8">
						<GroupHeading
							count={
								<span
									aria-label={`${captures.filter((capture) => stateOf(capture) === 'seen' || isFlagged(capture)).length} of ${captures.length} reviewed`}
								>
									{
										captures.filter((capture) => stateOf(capture) === 'seen' || isFlagged(capture))
											.length
									}
									/{captures.length}
								</span>
							}
						>
							{label}
						</GroupHeading>
						<GroupItems aria-label={label}>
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
						</GroupItems>
					</Box>
				))}
			</Box>
			<Box marginBlockStart="space.8" paddingBlockStart="space.8">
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
			</Box>
		</Box>
	);
}

function GroupHeading({ children, count }: { children: ReactNode; count?: ReactNode }) {
	return (
		<Box
			alignItems="start"
			display="flex"
			gap="space.8"
			justifyContent="space-between"
			paddingBlock="space.4"
			paddingInline="space.8"
		>
			<Text color="secondary" fontWeight="heading" typography="caption">
				{children}
			</Text>
			{count ? (
				<Text
					color="secondary"
					fontVariantNumeric="tabular-nums"
					fontWeight="heading"
					typography="caption"
				>
					{count}
				</Text>
			) : null}
		</Box>
	);
}

function GroupItems({
	'aria-label': label,
	children,
}: {
	'aria-label': string;
	children: ReactNode;
}) {
	return (
		<Stack aria-label={label} elementType="ul" listStyle="none" margin="0" padding="0">
			{children}
		</Stack>
	);
}

function ContentsLink({
	children,
	current,
	currentRef,
	href,
	onFollow,
}: {
	children: ReactNode;
	current: boolean;
	currentRef?: React.Ref<HTMLAnchorElement>;
	href: string;
	onFollow: () => void;
}) {
	function follow(event: MouseEvent<HTMLAnchorElement>) {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		onFollow();
	}
	return (
		<Box
			alignItems="center"
			borderRadius="control"
			display="flex"
			gap="space.8"
			paddingBlock="space.4"
			paddingInline="space.8"
			renderRoot={({ children: content, ...domProps }) => (
				<a
					{...domProps}
					aria-current={current ? 'page' : undefined}
					className={cx(domProps.className, styles.item)}
					href={href}
					onClick={follow}
					ref={(node) => {
						domProps.ref(node);
						if (typeof currentRef === 'function') currentRef(node);
						else if (currentRef) currentRef.current = node;
					}}
				>
					{content}
				</a>
			)}
		>
			{children}
		</Box>
	);
}

export function ReviewFilters({
	autoFocus = false,
	hasStatuses = true,
	hideViewed,
	id,
	onHideViewed,
	onQuery,
	onStatus,
	query,
	status,
}: {
	autoFocus?: boolean;
	hasStatuses?: boolean;
	hideViewed: boolean;
	id: string;
	onHideViewed: (value: boolean) => void;
	onQuery: (value: string) => void;
	onStatus: (value: StatusFilter) => void;
	query: string;
	status: StatusFilter;
}) {
	const input = useRef<HTMLInputElement>(null);
	useEffect(() => {
		if (autoFocus) input.current?.focus();
	}, [autoFocus]);

	return (
		<Stack gap="space.8" minInlineSize="0">
			<TextInputField
				aria-label="Search captures"
				inputId={id}
				inputRef={input}
				onChange={onQuery}
				placeholder="Search captures"
				prefix={<Icon name="search" size="small" />}
				size="small"
				type="search"
				value={query}
			/>
			<Cluster gap="space.8">
				{hasStatuses || status !== 'all' ? (
					<SelectField
						aria-label="Status"
						items={STATUS_ITEMS}
						onChange={(value) =>
							onStatus(STATUS_FILTERS.find((filter) => filter === value) ?? 'all')
						}
						size="small"
						value={status}
					>
						{(item) => <SelectItem id={item.id}>{item.label}</SelectItem>}
					</SelectField>
				) : null}
				<CheckboxField
					isSelected={hideViewed}
					label="Hide reviewed"
					onChange={onHideViewed}
					size="small"
				/>
			</Cluster>
		</Stack>
	);
}
