/** Reads the grading results, the screenshots, and the guidance an agent used out of one run. */

import { CHECKS_MARKER, SCREENSHOT_MARKER } from '../grading/markers.js';
import type { CheckResult } from '../grading/markers.js';

export interface GuidanceUse {
	/** Whether the agent ran the registered skill. */
	isSkillInvoked: boolean;
	/** Whether Claude Code offered the skill to the agent. */
	isSkillListed: boolean;
	/** Tool calls that name the skill inside the installed package. */
	packagedSkillReads: number;
	/** Tool calls that name the README of a Luke UI package. */
	readmeReads: number;
	/** URLs and searches in the agent's tool calls. */
	web: Array<string>;
}

interface GradingOutput {
	/** Empty when grading did not finish. */
	checks: Array<CheckResult>;
	/** The output without the encoded images. */
	output: string;
	screenshots: Array<{ image: Buffer; name: string }>;
}

export function readGradingOutput(raw: string): GradingOutput {
	const checks: Array<CheckResult> = [];
	const screenshots: GradingOutput['screenshots'] = [];
	const kept = raw.split('\n').filter((line) => {
		if (line.startsWith(CHECKS_MARKER)) {
			checks.push(...(JSON.parse(line.slice(CHECKS_MARKER.length)) as Array<CheckResult>));
			return false;
		}
		if (line.startsWith(SCREENSHOT_MARKER)) {
			const [name = '', image = ''] = line.slice(SCREENSHOT_MARKER.length).split(':');
			screenshots.push({ image: Buffer.from(image, 'base64'), name });
			return false;
		}
		return true;
	});
	return { checks, output: kept.join('\n'), screenshots };
}

const PACKAGED_SKILL_PATTERN = /node_modules\/@luke-ui\/react\/skills/;
const README_PATTERN = /@luke-ui\/[\w-]+\/README\.md/;
const SKILL_LISTING_PATTERN = /^- luke-ui\b/m;
const URL_PATTERN = /https?:\/\/[^\s"'\\)]+/g;

/** Reads a Claude Code transcript, one JSON event per line. */
export function readGuidanceUse(transcript: string): GuidanceUse {
	const use: GuidanceUse = {
		isSkillInvoked: false,
		isSkillListed: false,
		packagedSkillReads: 0,
		readmeReads: 0,
		web: [],
	};
	for (const line of transcript.split('\n')) {
		const event = parseEvent(line);
		if (event?.attachment?.type === 'skill_listing') {
			use.isSkillListed ||= SKILL_LISTING_PATTERN.test(event.attachment.content ?? '');
		}
		const content = event?.message?.content;
		if (event?.type !== 'assistant' || !Array.isArray(content)) continue;
		for (const block of content) {
			if (block.type !== 'tool_use') continue;
			const input = JSON.stringify(block.input ?? {});
			if (block.name === 'Skill' && input.includes('"luke-ui"')) use.isSkillInvoked = true;
			if (PACKAGED_SKILL_PATTERN.test(input)) use.packagedSkillReads += 1;
			if (README_PATTERN.test(input)) use.readmeReads += 1;
			if (block.name === 'WebSearch') use.web.push(input);
			// Only fetches and commands reach the network. An edit can contain a URL without using it.
			if (block.name === 'WebFetch' || block.name === 'Bash') {
				use.web.push(...(input.match(URL_PATTERN) ?? []));
			}
		}
	}
	return use;
}

interface TranscriptEvent {
	attachment?: { content?: string; type?: string };
	message?: { content?: Array<{ input?: unknown; name?: string; type: string }> | string };
	type?: string;
}

function parseEvent(line: string): TranscriptEvent | undefined {
	if (line.trim() === '') return undefined;
	try {
		return JSON.parse(line) as TranscriptEvent;
	} catch {
		return undefined;
	}
}
