"use client";

import { Editor, Monaco } from "@monaco-editor/react";
import { type editor } from "monaco-editor";
import { MultyxTypeDeclaration } from "../../../multyx";
import nightOwl from "../../../nightowl.json";
import { useEffect, useState, useRef } from "react";
import { EditorState } from "../../editor";
import { EditorStateDispatch } from "../../editor";

// Sidebar component
export default function CodeEditor({ codeUuid, editorState, editorStateDispatch }: { codeUuid: string, editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    const [theme, setTheme] = useState("light"); // Theme of the editor
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

    // Update the theme when the user toggles dark mode
    useEffect(() => {
        editorStateDispatch({ action: "load", content: codeUuid });

        const observer = new MutationObserver(() => {
            if(document.documentElement.classList.contains("dark")) {
                setTheme("dark");
            } else {
                setTheme("light");
            }
        });
        observer.observe(document.documentElement, { attributes: true });
        
        setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
    }, []);


    // Add multyx autofill and type definitions into editor
    const monacoMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        monaco.editor.setTheme(theme === "dark" ? "nightowl" : "vs");

        editorRef.current = editor;
    }

    // Render the sidebar
    return (<Editor
        className="shadow-transparent !z-0"
        theme={theme == "dark" ? "nightowl" : "vs"}
        options={{
            minimap: {
                enabled: false
            }
        }}
        language="typescript"
        value={editorState.codes[codeUuid]?.code ?? ""}
        onMount={monacoMount}
        onChange={code => editorStateDispatch({ action: "edit", content: code })}
    />);
}