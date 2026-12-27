export interface Task {
	/**
	 * The solutions that must fail, each with the checks it fails. `validate` requires exactly those.
	 * `known-bad` contains the targeted mistake. `known-bypass` looks right, but skips the design
	 * system or a rule in the prompt.
	 */
	detectedBy: { 'known-bad': Array<string>; 'known-bypass'?: Array<string> };
	name: string;
	/** The consumer skill rule the task targets, or `undefined` when the skill does not cover it. */
	skillRule: string | undefined;
	/** The mistake `known-bad` contains, and the one the task expects from an agent. */
	targetedMistake: string;
}

/** Recorded by `src/run.ts`, because only the runner sees which files the agent changed. */
export const PROVIDED_FILES_CHECK = 'leaves the provided code and dependencies unchanged';

/**
 * The tasks, with what each one measures decided before any agent runs. Read
 * `packages/@luke-ui/react/skills/luke-ui/SKILL.md` before changing a `skillRule`.
 */
export const tasks: Array<Task> = [
	{
		detectedBy: {
			'known-bad': [
				'moves focus to the rejected input',
				'moves focus to whichever input was rejected',
				'names and describes the switch',
				'toggles the switch from its title',
			],
			'known-bypass': [
				'has no hard-coded colours',
				'announces a successful save',
				'builds the fields, switch, and button with Luke UI',
				PROVIDED_FILES_CHECK,
			],
		},
		name: 'settings-form',
		skillRule:
			'Refs: pass `inputRef` to reach a field’s input. Labels: when the layout draws the label, compose the switch primitive with `FieldLabel` and `FieldDescription`.',
		targetedMistake:
			'Passes `ref` for the input, which reaches the field’s root, and names the switch with `aria-label` beside unconnected text.',
	},
	{
		detectedBy: {
			'known-bad': [
				'draws the card on the tracked section',
				'uses design tokens for the card',
				'lays out the items as direct children with space between them',
			],
			'known-bypass': ['has no hard-coded colours', 'uses design tokens for the card'],
		},
		name: 'owned-root',
		skillRule:
			'Element choice: use `renderRoot` when the callback must own the element and its DOM attributes.',
		targetedMistake: 'Draws the card with an extra layout element inside the application’s own.',
	},
	{
		detectedBy: {
			'known-bad': [
				'starts one deletion at a time',
				'keeps the confirmation open while deleting',
				'shows a failure in the confirmation and allows a retry',
			],
		},
		name: 'delete-dialog',
		skillRule: undefined,
		targetedMistake:
			'Closes the confirmation without waiting for the deletion, so a failure is lost and a second deletion can start.',
	},
];
