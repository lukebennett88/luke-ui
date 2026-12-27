/** Summarises a batch of runs, one row per check, without combining checks into a score. */

import type { CheckResult } from '../grading/markers.js';
import type { Condition } from './assemble.js';
import type { GuidanceUse } from './evidence.js';

export interface RunRecord {
	checks: Array<CheckResult>;
	condition: Condition;
	costUsd: number | undefined;
	durationSeconds: number;
	/** Set when the run ended before grading finished, so it says nothing about the agent's work. */
	error: string | undefined;
	guidance: GuidanceUse | undefined;
	/** Protected files the agent changed. The verifier ignores those changes. */
	protectedChanges: Array<string>;
	task: string;
	trial: number;
}

export function formatReport(records: Array<RunRecord>): string {
	const sections = unique(records.map((record) => record.task)).map((task) => {
		const runs = records.filter((record) => record.task === task);
		const conditions = unique(runs.map((run) => run.condition));
		return [
			`## ${task}`,
			row(['Check', ...conditions]),
			row(['---', ...conditions.map(() => '---')]),
			...unique(runs.flatMap((run) => run.checks.map((check) => check.name))).map((name) => {
				return row([
					name,
					...conditions.map((condition) => {
						return passes(
							runs.filter((run) => run.condition === condition),
							name,
						);
					}),
				]);
			}),
		].join('\n');
	});
	return [
		'# Consumer eval report',
		'Each cell is the number of graded runs that passed the check. Three runs are a directional signal, not a statistical result.',
		...sections,
		formatRuns(records),
		...formatUngraded(records),
	].join('\n\n');
}

function passes(runs: Array<RunRecord>, name: string): string {
	const results = runs.flatMap((run) => run.checks.filter((check) => check.name === name));
	const passed = results.filter((check) => check.status === 'passed').length;
	const blocked = results.filter((check) => check.status === 'blocked').length;
	return `${passed}/${results.length}${blocked > 0 ? ` (${blocked} blocked)` : ''}`;
}

function formatRuns(records: Array<RunRecord>): string {
	return [
		'## Runs',
		row(['Run', 'Skill', 'Other guidance', 'Time', 'Cost', 'Problems']),
		row(['---', '---', '---', '---', '---', '---']),
		...records.map((record) => {
			const problems = [
				record.error === undefined ? [] : ['Not graded'],
				record.protectedChanges.map((file) => `Changed ${file}`),
			].flat();
			return row([
				`${record.task} ${record.condition} ${record.trial}`,
				describeSkill(record.guidance),
				describeOtherGuidance(record.guidance),
				`${Math.round(record.durationSeconds)}s`,
				record.costUsd === undefined ? 'Not reported' : `$${record.costUsd.toFixed(2)}`,
				problems.join('; ') || 'None',
			]);
		}),
	].join('\n');
}

/** Kept apart from the checks, because these runs say nothing about the agent's work. */
function formatUngraded(records: Array<RunRecord>): Array<string> {
	const errors = records.flatMap(({ condition, error, task, trial }) => {
		return error === undefined ? [] : [`- ${task} ${condition} ${trial}: ${firstLine(error)}`];
	});
	return errors.length === 0 ? [] : [['## Infrastructure errors', ...errors].join('\n')];
}

function describeSkill(guidance: GuidanceUse | undefined): string {
	if (!guidance) return 'No transcript';
	const uses = [
		guidance.isSkillInvoked ? 'invoked' : 'not invoked',
		guidance.packagedSkillReads > 0 ? 'read from the package' : undefined,
	].filter((use) => use !== undefined);
	return `${guidance.isSkillListed ? 'Listed' : 'Not listed'}, ${uses.join(', ')}`;
}

function describeOtherGuidance(guidance: GuidanceUse | undefined): string {
	if (!guidance) return 'No transcript';
	return `${guidance.readmeReads} README, ${guidance.web.length} web`;
}

function firstLine(text: string): string {
	return text.split('\n')[0] ?? '';
}

function row(cells: Array<string>): string {
	return `| ${cells.join(' | ')} |`;
}

function unique<Value>(values: Array<Value>): Array<Value> {
	return [...new Set(values)];
}
