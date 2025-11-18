"use client";

import { Editor } from "@monaco-editor/react";
import type { Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import { useEffect, useMemo, useRef } from "react";
import { setupMultyxMonaco } from "~/app/edit/[id]/multyx/code/code";
import type { WorkspaceNode } from "~/app/edit/[id]/multyx/reducer/types";

type Language = 'ts' | 'js' | 'html' | 'css';

export interface SingleLineCodeEditorProps {
    value: string;
    language: Language;
    isAsync?: boolean;
    onChange: (value: string) => void;
    allowedNodeIds: string[];
    nodesMap: Record<string, WorkspaceNode>;
    className?: string;
    contextBlocks?: Array<{ name: string; type: string }>;
    expressionType?: string;
    onEnter?: () => void;
    onArrowUp?: () => void;
    onArrowDown?: () => void;
}

export default function SingleLineCodeEditor(props: SingleLineCodeEditorProps) {
    const { value, language, isAsync, onChange, allowedNodeIds, nodesMap, className, contextBlocks, expressionType, onEnter, onArrowUp, onArrowDown } = props;
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const monacoRef = useRef<Monaco | null>(null);
    const onEnterRef = useRef(onEnter);
    const onArrowUpRef = useRef(onArrowUp);
    const onArrowDownRef = useRef(onArrowDown);
    const setupRef = useRef<{ update: (opts?: { allowedNodeIds?: string[]; nodesMap?: Record<string, WorkspaceNode>; isAsync?: boolean; contextBlocks?: Array<{ name: string; type: string }>; expressionType?: string }) => void } | null>(null);

    // Keep callbacks refs up to date
    useEffect(() => {
        onEnterRef.current = onEnter;
        onArrowUpRef.current = onArrowUp;
        onArrowDownRef.current = onArrowDown;
    }, [onEnter, onArrowUp, onArrowDown]);

    const monacoLanguage = useMemo(() => {
        return language === 'ts' ? 'typescript' : language === 'js' ? 'javascript' : language;
    }, [language]);

    const sanitize = (text: string) => text.replace(/\r?\n/g, " ");

    const onMount = (instance: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        editorRef.current = instance;
        monacoRef.current = monaco;

        // Enforce single-line behavior and handle arrow keys
        instance.onKeyDown((e) => {
            const Enter = monaco.KeyCode.Enter;
            const UpArrow = monaco.KeyCode.UpArrow;
            const DownArrow = monaco.KeyCode.DownArrow;
            
            if (e.keyCode === Enter) {
                e.preventDefault();
                e.stopPropagation();
                onEnterRef.current?.();
            } else if (e.keyCode === UpArrow) {
                e.preventDefault();
                e.stopPropagation();
                onArrowUpRef.current?.();
            } else if (e.keyCode === DownArrow) {
                e.preventDefault();
                e.stopPropagation();
                onArrowDownRef.current?.();
            }
        });

        instance.onDidPaste(() => {
            const model = instance.getModel();
            if (!model) return;
            const text = model.getValue();
            const cleaned = sanitize(text);
            if (cleaned !== text) model.setValue(cleaned);
        });

        // Shared setup
        setupRef.current = setupMultyxMonaco(instance, monaco, {
            language,
            isAsync,
            allowedNodeIds,
            nodesMap,
            contextBlocks,
            expressionType
        });
    };

    // Update declarations and diagnostics when inputs change
    useEffect(() => {
        if (!setupRef.current) return;
        setupRef.current.update({ allowedNodeIds, nodesMap, isAsync, contextBlocks, expressionType });
    }, [allowedNodeIds, nodesMap, isAsync, contextBlocks, expressionType]);

    return (
        <Editor
            // -mx-2 *:px-4 cause theres some blue line idk how to fix
            className={"!z-0 w-full -mx-2 *:px-4 " + (className ?? "")}
            theme={document.documentElement.classList.contains("dark") ? "nightowl" : "vs"}
            options={{
                lineNumbers: "off",
                glyphMargin: false,
                folding: false,
                minimap: { enabled: false },
                scrollbar: { vertical: "hidden", horizontal: "hidden" },
                wordWrap: "off",
                lineDecorationsWidth: 0,
                lineNumbersMinChars: 0,
                overviewRulerLanes: 0,
                overviewRulerBorder: false,
                renderLineHighlight: "none",
                automaticLayout: true,
                cursorStyle: "line",
                placeholder: "Send a command to the console...",
                fontSize: 14,
                padding: { top: 4, bottom: 2 },
                tabSize: 2,
            }}
            height={28}
            language={monacoLanguage}
            value={value}
            onMount={onMount}
            onChange={(code) => {
                const v = sanitize(code ?? "");
                if (v !== (code ?? "")) {
                    const model = editorRef.current?.getModel();
                    model?.setValue(v);
                }
                onChange(v);
            }}
        />
    );
}


