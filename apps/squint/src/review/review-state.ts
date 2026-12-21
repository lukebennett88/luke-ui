import type { SeenEntries } from './seen-store.js';

type UndoOffer = {
	href: string;
	label: string;
	previous: SeenEntries;
};

export type UndoState = { isHeld: boolean; offer: UndoOffer };
