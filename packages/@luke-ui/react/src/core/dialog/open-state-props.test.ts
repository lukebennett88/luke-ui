import { assertType, test } from 'vite-plus/test';
import type { AlertDialogProps } from '../../exports/alert-dialog.js';
import type { DialogProps } from '../../exports/dialog.js';

function onOpenChange(_isOpen: boolean) {}

test('Dialog takes isOpen and onOpenChange together or not at all', () => {
	assertType<DialogProps>({ children: null, title: 'Title' });
	assertType<DialogProps>({ children: null, isOpen: true, onOpenChange, title: 'Title' });
	// @ts-expect-error A controlled dialog needs onOpenChange to close.
	assertType<DialogProps>({ children: null, isOpen: true, title: 'Title' });
	// @ts-expect-error onOpenChange without isOpen belongs on the DialogTrigger.
	assertType<DialogProps>({ children: null, onOpenChange, title: 'Title' });
});

test('AlertDialog takes isOpen and onOpenChange together or not at all', () => {
	const props = {
		confirmAction: () => {},
		confirmLabel: 'Delete',
		description: 'This cannot be undone.',
		title: 'Delete project?',
	};
	assertType<AlertDialogProps>(props);
	assertType<AlertDialogProps>({ ...props, isOpen: true, onOpenChange });
	// @ts-expect-error A controlled dialog needs onOpenChange to close.
	assertType<AlertDialogProps>({ ...props, isOpen: true });
	// @ts-expect-error onOpenChange without isOpen belongs on the DialogTrigger.
	assertType<AlertDialogProps>({ ...props, onOpenChange });
});
