import { createElement } from 'react';
import type { HTMLAttributes } from 'react';
import { assertType, expectTypeOf, test } from 'vite-plus/test';
import type { AspectRatioProps } from '../../exports/aspect-ratio.js';
import type { BleedProps } from '../../exports/bleed.js';
import type { BoxProps } from '../../exports/box.js';
import type { ClusterProps } from '../../exports/cluster.js';
import type { ContainerProps } from '../../exports/container.js';
import type { GridItemProps, GridProps } from '../../exports/grid.js';
import type { HeadingProps } from '../../exports/heading.js';
import type { LockupBodyProps, LockupProps, LockupRailProps } from '../../exports/lockup.js';
import type { StackProps } from '../../exports/stack.js';
import type { TextProps } from '../../exports/text.js';
import type { VisuallyHiddenProps } from '../../exports/visually-hidden.js';

/** Components whose `renderRoot` callback sets the DOM attributes on its own element. */
interface CallerOwnsAttributes {
	AspectRatio: AspectRatioProps;
	Bleed: BleedProps;
	Box: BoxProps;
	Cluster: ClusterProps;
	Container: ContainerProps;
	Grid: GridProps;
	GridItem: GridItemProps;
	Lockup: LockupProps;
	LockupBody: LockupBodyProps;
	LockupRail: LockupRailProps;
	Stack: StackProps;
	VisuallyHidden: VisuallyHiddenProps;
}

/** Names of the components above that accept `Value` as their props. */
type AcceptedBy<Value> = {
	[Name in keyof CallerOwnsAttributes]: Value extends CallerOwnsAttributes[Name] ? Name : never;
}[keyof CallerOwnsAttributes];

const attributes: HTMLAttributes<HTMLElement> = {};
const handlers = { onFocus: () => {} };
const renderRoot = (domProps: object) => createElement('section', domProps);

/** Valid for every component above. `Container` requires `maxInlineSize`. */
type RenderRootProps = { maxInlineSize: 'container.672'; renderRoot: typeof renderRoot };

test('every layout component accepts renderRoot with its presentation props', () => {
	expectTypeOf<AcceptedBy<RenderRootProps>>().toEqualTypeOf<keyof CallerOwnsAttributes>();
	expectTypeOf<
		AcceptedBy<RenderRootProps & { children: string; className: string; style: object }>
	>().toEqualTypeOf<keyof CallerOwnsAttributes>();
	assertType<BoxProps>({ ...attributes, id: 'box', onFocus: () => {} });
});

test('no layout component accepts DOM attributes beside renderRoot', () => {
	expectTypeOf<AcceptedBy<RenderRootProps & { id: string }>>().toEqualTypeOf<never>();
	expectTypeOf<AcceptedBy<RenderRootProps & typeof attributes>>().toEqualTypeOf<never>();
	expectTypeOf<AcceptedBy<RenderRootProps & typeof handlers>>().toEqualTypeOf<never>();
	// @ts-expect-error Direct attributes belong on the element the callback returns.
	assertType<BoxProps>({ id: 'box', renderRoot });
	// @ts-expect-error Spread attributes belong there too.
	assertType<BoxProps>({ ...attributes, renderRoot });
	// @ts-expect-error Spread handlers belong there too.
	assertType<VisuallyHiddenProps>({ ...handlers, renderRoot });
});

test('Text and Heading forward DOM attributes to renderRoot', () => {
	assertType<TextProps>({ id: 'text', ...handlers, renderRoot });
	assertType<HeadingProps>({ id: 'heading', level: 2, ...handlers, renderRoot });
});
