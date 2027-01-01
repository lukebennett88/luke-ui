const COMMENT_PATTERN = /\/\*[\s\S]*?\*\/|\/\/.*$/gm;
const POINTER_CURSOR_PATTERN = /\bcursor['"]?\s*:[^,;}]*(['"`])pointer\1/;

/** Whether a style source sets `cursor: pointer`, whatever its quotes. Comments do not count. */
export function setsPointerCursor(source: string): boolean {
	return POINTER_CURSOR_PATTERN.test(source.replace(COMMENT_PATTERN, ''));
}
