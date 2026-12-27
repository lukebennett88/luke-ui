import { Box } from '@luke-ui/react/box';
import { Button } from '@luke-ui/react/button';
import type { ButtonProps } from '@luke-ui/react/button';
import { Stack } from '@luke-ui/react/stack';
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
	const [isFormatting, setIsFormatting] = useState(false);

	useEffect(() => {
		void loadPlaygroundTypes();
	}, []);

	const handleMount: OnMount = (editor, monaco) => {
		editorRef.current = editor;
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

	// Loads as one undoable edit, so a template never discards the code it replaces.
	const handleLoadTemplate = (source: string) => {
		const editor = editorRef.current;
		const model = editor?.getModel();
		if (!editor || !model) return;
		editor.pushUndoStop();
		editor.executeEdits('template', [{ range: model.getFullModelRange(), text: source }]);
		editor.pushUndoStop();
		editor.setPosition({ column: 1, lineNumber: 1 });
		editor.setScrollPosition({ scrollLeft: 0, scrollTop: 0 });
	};

	const handleUndo: ButtonProps['onPress'] = ({ target }) => {
		editorRef.current?.trigger('toolbar', 'undo', null);
		// Monaco's undo focuses the editor, where a second Enter would type into the code.
		if (target instanceof HTMLElement) target.focus();
	};

	return (
		<Stack blockSize="100%" minBlockSize="0">
			<PlaygroundPaneToolbar gap="space.8">
				<TemplateMenu onLoad={handleLoadTemplate} />
				<Button isPending={isFormatting} onPress={() => void handleFormat()} size="small">
					Format
				</Button>
				{/* Touch keyboards have no undo shortcut. */}
				<Button onPress={handleUndo} size="small">
					Undo
				</Button>
			</PlaygroundPaneToolbar>
			<Box flexBasis="auto" flexGrow="1" flexShrink="1" minBlockSize="0">
				<Editor
					defaultLanguage="typescript"
					defaultValue={defaultValue}
					height="100%"
					loading={<EditorSkeleton code={defaultValue} showPill={showLoadingPill} />}
					onChange={(value) => onChange(value ?? '')}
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
