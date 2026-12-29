import { lazy } from 'react';
import type { ComponentType } from 'react';
import scratchStarterSource from './scratch-starter.tsx?raw';
import commentThread from './templates/comment-thread.tsx?raw';
import emptyState from './templates/empty-state.tsx?raw';
import notificationInbox from './templates/notification-inbox.tsx?raw';
import notificationSettings from './templates/notification-settings.tsx?raw';
import orderTracking from './templates/order-tracking.tsx?raw';
import pageNotFound from './templates/page-not-found.tsx?raw';
import pricingPlans from './templates/pricing-plans.tsx?raw';
import profileSettings from './templates/profile-settings.tsx?raw';
import setupChecklist from './templates/setup-checklist.tsx?raw';
import shoppingCart from './templates/shopping-cart.tsx?raw';
import signInForm from './templates/sign-in-form.tsx?raw';
import staffDirectory from './templates/staff-directory.tsx?raw';
import teamMembers from './templates/team-members.tsx?raw';

/** Code that the Playground can load in place of what the editor holds. */
export type PlaygroundStarter = {
	name: string;
	source: string;
};

export type TemplateCategory = 'Account' | 'App states' | 'Collaboration' | 'Commerce';

export type PlaygroundTemplate = PlaygroundStarter & {
	category: TemplateCategory;
	/** What the template covers, in one line. The gallery's search also matches it. */
	description: string;
	/** The template itself, loaded when its miniature scrolls into view. */
	Preview: ComponentType;
};

/** The named templates. The gallery groups them by category, in the order each first appears. */
export const templates: ReadonlyArray<PlaygroundTemplate> = [
	{
		category: 'Collaboration',
		description: 'Invite, change roles, and remove',
		name: 'Team members',
		Preview: lazy(() => import('./templates/team-members.js')),
		source: teamMembers,
	},
	{
		category: 'Collaboration',
		description: 'Reply to a discussion and resolve it',
		name: 'Comment thread',
		Preview: lazy(() => import('./templates/comment-thread.js')),
		source: commentThread,
	},
	{
		category: 'Collaboration',
		description: 'Open updates to read them, or filter to unread',
		name: 'Notification inbox',
		Preview: lazy(() => import('./templates/notification-inbox.js')),
		source: notificationInbox,
	},
	{
		category: 'Collaboration',
		description: 'Search and filter a list as you type',
		name: 'Staff directory',
		Preview: lazy(() => import('./templates/staff-directory.js')),
		source: staffDirectory,
	},
	{
		category: 'Commerce',
		description: 'Compare plans, then confirm a switch',
		name: 'Pricing plans',
		Preview: lazy(() => import('./templates/pricing-plans.js')),
		source: pricingPlans,
	},
	{
		category: 'Commerce',
		description: 'Quantities, delivery, and placing the order',
		name: 'Shopping cart',
		Preview: lazy(() => import('./templates/shopping-cart.js')),
		source: shoppingCart,
	},
	{
		category: 'Commerce',
		description: 'Delivery progress and order details',
		name: 'Order tracking',
		Preview: lazy(() => import('./templates/order-tracking.js')),
		source: orderTracking,
	},
	{
		category: 'App states',
		description: 'Onboarding steps with progress',
		name: 'Setup checklist',
		Preview: lazy(() => import('./templates/setup-checklist.js')),
		source: setupChecklist,
	},
	{
		category: 'App states',
		description: 'An empty list that creates its first item',
		name: 'Empty state',
		Preview: lazy(() => import('./templates/empty-state.js')),
		source: emptyState,
	},
	{
		category: 'App states',
		description: 'A 404 page with somewhere to go next',
		name: 'Page not found',
		Preview: lazy(() => import('./templates/page-not-found.js')),
		source: pageNotFound,
	},
	{
		category: 'Account',
		description: 'Email and password, validated with Zod',
		name: 'Sign-in form',
		Preview: lazy(() => import('./templates/sign-in-form.js')),
		source: signInForm,
	},
	{
		category: 'Account',
		description: 'Personal details and visibility',
		name: 'Profile settings',
		Preview: lazy(() => import('./templates/profile-settings.js')),
		source: profileSettings,
	},
	{
		category: 'Account',
		description: 'A themed panel of alert switches',
		name: 'Notification settings',
		Preview: lazy(() => import('./templates/notification-settings.js')),
		source: notificationSettings,
	},
];

/** The smallest runnable component, for someone who wants none of the templates. */
export const scratchStarter: PlaygroundStarter = {
	name: 'Start from scratch',
	source: scratchStarterSource,
};

const pristineSources = new Set([...templates, scratchStarter].map(({ source }) => source));

/** Whether code is the unedited source of a template or the scratch starter. */
export function isPristineSource(code: string): boolean {
	return pristineSources.has(code);
}
