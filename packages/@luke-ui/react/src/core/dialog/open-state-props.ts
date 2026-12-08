/**
 * The open state of a composed dialog: controlled with both props, or owned by a surrounding
 * `DialogTrigger` with neither.
 */
export type DialogOpenStateProps =
	| {
			/**
			 * Whether the dialog is open (controlled). Pass it with `onOpenChange`. Omit both inside a
			 * `DialogTrigger`, which owns the open state.
			 */
			isOpen: boolean;
			/** Called with `false` when the dialog asks to close. Pass it with `isOpen`. */
			onOpenChange: (isOpen: boolean) => void;
	  }
	| {
			isOpen?: never;
			onOpenChange?: never;
	  };
