import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import { Stack } from '@luke-ui/react/stack';
import { VisuallyHidden } from '@luke-ui/react/visually-hidden';
import { Editor } from '@monaco-editor/react';
import type { OnMount } from '@monaco-editor/react';
import type * as Monaco from 'monaco-editor';
import { use, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { EditorSkeleton } from './editor-skeleton';
import {
	registerFormatDocumentKeybinding,
	registerPlaygroundFormatter,
	runFormatDocument,
} from './monaco-format.js';
import { ensurePlaygroundMonaco, loadPlaygroundTypes, monacoThemes } from './monaco-setup';
import { PlaygroundPaneToolbar } from './pane-toolbar.js';
import { TemplateMenu } from './template-menu.js';
import type { PlaygroundTemplate } from './templates.js';

type PlaygroundEditorProps = {
	defaultValue: string;
	onChange: (code: string) => void;
	showLoadingPill: boolean;
};

export default function PlaygroundEditor({
	defaultValue,
	onChange,
	showLoadingPill,
}: PlaygroundEditorProps) {
	// Suspends (showing the skeleton) until Monaco's themes and tokenizer exist.
	use(ensurePlaygroundMonaco());
	const theme = useSiteTheme();
	const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
	const templatesButtonRef = useRef<HTMLButtonElement>(null);
	const [isReady, setIsReady] = useState(false);
	const [isFormatting, setIsFormatting] = useState(false);
	const [canUndo, setCanUndo] = useState(false);
	const [announcement, setAnnouncement] = useState<string | null>(null);

	useEffect(() => {
		void loadPlaygroundTypes();
	}, []);

	const handleMount: OnMount = (editor, monaco) => {
		editorRef.current = editor;
		// Monaco can restore the undo history of a model it opened earlier in this tab.
		setCanUndo(editor.getModel()?.canUndo() ?? false);
		setIsReady(true);
		registerPlaygroundFormatter(monaco);
		registerFormatDocumentKeybinding(editor, monaco);
	};

	const handleFormat = async () => {
		if (isFormatting) return;
		setIsFormatting(true);
		try {
			await runFormatDocument(editorRef.current);
		} finally {
			setIsFormatting(false);
		}
	};

	const handleChange = () => {
		const editor = editorRef.current;
		if (!editor) return;
		setCanUndo(editor.getModel()?.canUndo() ?? false);
		setAnnouncement(null);
		onChange(readCode(editor));
	};

	const handleLoadTemplate = ({ name, source }: PlaygroundTemplate) => {
		const editor = editorRef.current;
		if (!editor || readCode(editor) === source) return;
		replaceCode(editor, source);
		setAnnouncement(`${name} loaded`);
	};

	// Undoes on the model, because the editor's undo command also focuses the editor.
	const handleUndo = () => {
		const model = editorRef.current?.getModel();
		if (!model) return;
		void model.undo();
		// The button is about to be disabled, which would drop its focus.
		if (!model.canUndo()) templatesButtonRef.current?.focus();
	};

	return (
		<Stack blockSize="100%" minBlockSize="0">
			<PlaygroundPaneToolbar gap="space.8">
				<TemplateMenu
					isDisabled={!isReady}
					onLoad={handleLoadTemplate}
					triggerRef={templatesButtonRef}
				/>
				<Button isPending={isFormatting} onPress={() => void handleFormat()} size="small">
					Format
				</Button>
				{/* Touch keyboards have no undo shortcut. */}
				<Button isDisabled={!canUndo} onPress={handleUndo} size="small">
					Undo
				</Button>
				{/* Focus returns to the Templates button, so this reports what changed in the editor. */}
				<VisuallyHidden role="status">{announcement}</VisuallyHidden>
			</PlaygroundPaneToolbar>
			<Box flexBasis="auto" flexGrow="1" flexShrink="1" minBlockSize="0">
				<Editor
					defaultLanguage="typescript"
					defaultValue={defaultValue}
					height="100%"
					loading={<EditorSkeleton code={defaultValue} showPill={showLoadingPill} />}
					onChange={handleChange}
					onMount={handleMount}
					options={{
						automaticLayout: true,
						fixedOverflowWidgets: true,
						folding: false,
						fontFamily:
							'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
						fontSize: 13,
						lineHeight: 20,
						lineNumbersMinChars: 3,
						minimap: { enabled: false },
						padding: { top: 12 },
						scrollBeyondLastLine: false,
						tabSize: 2,
					}}
					path="file:///playground/index.tsx"
					theme={theme}
				/>
			</Box>
		</Stack>
	);
}

/** Reads the code with `\n` line endings, because an empty Monaco model uses `\r\n` on Windows. */
function readCode(editor: Monaco.editor.IStandaloneCodeEditor): string {
	return editor.getValue({ lineEnding: '\n', preserveBOM: false });
}

/** Replaces all the code as one undoable edit. */
function replaceCode(editor: Monaco.editor.IStandaloneCodeEditor, code: string): void {
	const model = editor.getModel();
	if (!model) return;
	editor.pushUndoStop();
	editor.executeEdits('template', [{ range: model.getFullModelRange(), text: code }]);
	editor.pushUndoStop();
	editor.setPosition({ column: 1, lineNumber: 1 });
	editor.setScrollPosition({ scrollLeft: 0, scrollTop: 0 });
}

function useSiteTheme(): (typeof monacoThemes)[keyof typeof monacoThemes] {
	const isDark = useSyncExternalStore(subscribeToRootClass, isRootDark, () => false);
	return isDark ? monacoThemes.dark : monacoThemes.light;
}

function isRootDark() {
	return document.documentElement.classList.contains('dark');
}

function subscribeToRootClass(onStoreChange: () => void) {
	const observer = new MutationObserver(onStoreChange);
	observer.observe(document.documentElement, { attributeFilter: ['class'] });
	return () => observer.disconnect();
}
