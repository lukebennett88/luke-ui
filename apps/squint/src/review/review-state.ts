import type { SeenEntries } from './seen-store.js';

export type UndoOffer = {
	href: string;
	label: string;
	previous: SeenEntries;
};
