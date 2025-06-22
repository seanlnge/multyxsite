"use client";

import { Editor } from "@monaco-editor/react";
import { WorkspaceNode } from "~/server/db/schema";
import { MultyxTypeDeclaration } from "../../multyx";
import nightOwl from "../../nightowl.json";
import { Monaco } from "@monaco-editor/react";
import { useEffect, useState } from "react";
import { EditorState } from "../editor";
import { EditorStateDispatch } from "../editor";

export default function Sidebar({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    if(!editorState.current.node) return <div>No node selected</div>;

    const [theme, setTheme] = useState("light");

    // Open a random file to start
    useEffect(() => {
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
    const addMultyxLibs = (_: any, monaco: Monaco) => {
        monaco.languages.typescript.javascriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        monaco.editor.setTheme(theme === "dark" ? "nightowl" : "vs");
    };

    return (
        <div className="flex flex-col gap-2 h-full">
            <div className="flex flex-row gap-2">
                <h1>{editorState.current.node.nodeType}</h1>
            </div>
            <div className="h-full flex-1">
            <Editor
                onChange={value => editorStateDispatch({ action: "edit", content: value })}
                className="shadow-transparent h-[calc(100vh-168px)] !z-0"
                theme={theme == "dark" ? "nightowl" : "vs"}
                language="typescript"
                value={editorState.current.code}
                onMount={addMultyxLibs}
            />
            </div>
        </div>
    );
}