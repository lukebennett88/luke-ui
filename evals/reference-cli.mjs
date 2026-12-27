#!/usr/bin/env node
/**
 * Stands in for the Claude Code CLI when `validate` grades a task's own solutions. It writes the
 * solution that `src/assemble.ts` put beside it, so the solution passes through the same install,
 * capture, and verifier steps as an agent's work, without a model or a credential. It fails when it
 * can see the hidden grading, because an agent could too.
 */

import { cpSync, existsSync } from 'node:fs';

if (process.argv.includes('--version')) {
	process.stdout.write('reference solution\n');
} else if (existsSync('EVAL.ts') || existsSync('PROMPT.md')) {
	throw new Error('The grading files are visible to the agent.');
} else {
	cpSync(new URL('solution', import.meta.url), 'src', { recursive: true });
}
