/** The lines that carry results out of the verifier sandbox in the test output. */
export const CHECKS_MARKER = '::luke-ui-checks::';
export const SCREENSHOT_MARKER = '::luke-ui-screenshot::';

export interface CheckResult {
	message?: string;
	name: string;
	/** `blocked` means the app did not build, so the check could not run. */
	status: 'blocked' | 'failed' | 'passed';
}
