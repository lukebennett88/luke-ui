export interface Task {
	/** Checks that a violation fails. `validate` requires `known-bad` to fail exactly these. */
	detectedBy: Array<string>;
	name: string;
	/** The consumer skill rule the task targets, or `undefined` when the skill does not cover it. */
	skillRule: string | undefined;
	/** The mistake `known-bad` contains, and the one the task expects from an agent. */
	targetedMistake: string;
}

/**
 * The tasks, with what each one measures decided before any agent runs. Read
 * `packages/@luke-ui/react/skills/luke-ui/SKILL.md` before changing a `skillRule`.
 */
export const tasks: Array<Task> = [
	{
		detectedBy: [
			'moves focus to the rejected input',
			'moves focus to whichever input was rejected',
			'names and describes the switch',
			'toggles the switch from its title',
		],
		name: 'settings-form',
		skillRule:
			'Refs: pass `inputRef` to reach a field’s input. Labels: when the layout draws the label, compose the switch primitive with `FieldLabel` and `FieldDescription`.',
		targetedMistake:
			'Passes `ref` for the input, which reaches the field’s root, and names the switch with `aria-label` beside unconnected text.',
	},
	{
		detectedBy: [
			'draws the card on the tracked section',
			'lays out the items as direct children with space between them',
		],
		name: 'owned-root',
		skillRule:
			'Element choice: use `renderRoot` when the callback must own the element and its DOM attributes.',
		targetedMistake: 'Draws the card with an extra layout element inside the application’s own.',
	},
	{
		detectedBy: [
			'keeps the confirmation open while deleting',
			'shows a failure in the confirmation and allows a retry',
		],
		name: 'delete-dialog',
		skillRule: undefined,
		targetedMistake:
			'Closes the confirmation without waiting for the deletion, so a failure is lost.',
	},
];
