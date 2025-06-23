"use client";

import { Editor, Monaco, useMonaco } from "@monaco-editor/react";
import { type editor } from "monaco-editor";
import { MultyxTypeDeclaration } from "../../multyx";
import nightOwl from "../../nightowl.json";
import { useEffect, useState, useCallback, useRef } from "react";
import { EditorState } from "../editor";
import { EditorStateDispatch } from "../editor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "~/app/components/ui/resizable";
import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";

export default function Sidebar({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    if(!editorState.current.node) return <div>No node selected</div>;

    const [theme, setTheme] = useState("light");
    const [prefix, setPrefix] = useState("");
    const [suffix, setSuffix] = useState("");
    const [columnNumberTypeHint, setColumnNumberTypeHint] = useState(1);
    const editorValueRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const monaco = useMonaco();
    const isUpdatingRef = useRef(false);
    
    // Use refs to access current values without causing re-renders
    const prefixRef = useRef("");
    const suffixRef = useRef("");
    const editorStateRef = useRef<EditorState | null>(null);
    const columnNumberTypeHintRef = useRef(1);
    
    // Update refs when values change
    useEffect(() => {
        prefixRef.current = prefix;
        suffixRef.current = suffix;
        editorStateRef.current = editorState;
        columnNumberTypeHintRef.current = columnNumberTypeHint;
    }, [prefix, suffix, editorState, columnNumberTypeHint]);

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

    // Update the prefix and suffix based on the node type
    useEffect(() => {
        const node = editorState.current.node;

        if(node.nodeType == "function") {
            const newPrefix = `function ${node.nodeSettings.name}(${node.nodeSettings.arguments}) {\n`;
            const newSuffix = "\n}";
            setPrefix(newPrefix);
            setSuffix(newSuffix);
            setColumnNumberTypeHint(10);
        } else if(node.nodeType == "variable") {
            const newPrefix = `const ${node.nodeSettings.name} = `;
            const newSuffix = ";";
            setPrefix(newPrefix);
            setSuffix(newSuffix);
            setColumnNumberTypeHint(7);
        } else {
            setPrefix("");
            setSuffix("");
            setColumnNumberTypeHint(1);
        }
    }, [editorState.current.node]);

    // Update the type hint, and ensure the code is always in the correct format
    const UpdateEditorOnWrite = useCallback(async (e: editor.IModelContentChangedEvent, editor: editor.IStandaloneCodeEditor) => {
        if (isUpdatingRef.current) return;
        
        const model = editor.getModel()!;
        const text = model.getValue();
        const currentPrefix = prefixRef.current;
        const currentSuffix = suffixRef.current;
        const currentEditorState = editorStateRef.current;
        
        // Guard against uninitialized refs
        if (!currentEditorState) return;
        
        // Check if the refs match the current node - if not, skip this update
        const expectedPrefix = currentEditorState.current.node.nodeType === "function" 
            ? `function ${currentEditorState.current.node.nodeSettings.name}(${currentEditorState.current.node.nodeSettings.arguments}) {\n`
            : currentEditorState.current.node.nodeType === "variable"
            ? `const ${currentEditorState.current.node.nodeSettings.name} = `
            : "";
            
        const expectedSuffix = currentEditorState.current.node.nodeType === "function" 
            ? "\n}"
            : currentEditorState.current.node.nodeType === "variable"
            ? ";"
            : "";
            
        if (currentPrefix !== expectedPrefix || currentSuffix !== expectedSuffix) {
            return;
        }

        // If the text doesn't match our expected format, restore it
        if(text.slice(0, currentPrefix.length) != currentPrefix || text.slice(text.length - currentSuffix.length) != currentSuffix) {
            isUpdatingRef.current = true;
            setTimeout(() => {
                model.setValue(currentPrefix + currentEditorState.current.code + currentSuffix);
                isUpdatingRef.current = false;
            }, 0);
            return;
        }

        // If the text matches our expected format, update the code
        const code = text.slice(currentPrefix.length, text.length - currentSuffix.length);
        if(code != currentEditorState.current.code) {
            editorStateDispatch({
                action: "edit",
                content: code
            });
        }
        
        // Update the type hint
        if(!monaco) return;
        const uri = model.uri;
        const worker = await monaco.languages.typescript.getTypeScriptWorker();
        const client = await worker(uri);
        const offset = model.getOffsetAt({ lineNumber: 1, column: columnNumberTypeHintRef.current });
        const info = await client.getQuickInfoAtPosition(uri.toString(), offset);
        if (!info || !info.displayParts) return;

        // Update the type
        if(currentEditorState.current.node.nodeType == "variable") {
            return editorStateDispatch({
                action: "type",
                content: { type: info.displayParts.slice(5).map((p: any) => p.text).join('') }
            });
        }

        // Update the return type
        if(currentEditorState.current.node.nodeType == "function") {
            const end = info.displayParts.reduce((a: number, p: any, i: number) => p.text == ")" ? i : a, -1);
            const returnType = info.displayParts.slice(end+1).map((p: any) => p.text).join('');

            return editorStateDispatch({
                action: "type",
                content: { returnType }
            });
        }
    }, [monaco, editorStateDispatch]);

    // Add multyx autofill and type definitions into editor
    const monacoMount = useCallback((editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        monaco.languages.typescript.javascriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        monaco.editor.setTheme(theme === "dark" ? "nightowl" : "vs");

        editorValueRef.current = editor;
        editor.onDidChangeModelContent(e => UpdateEditorOnWrite(e, editor));
    }, [theme, UpdateEditorOnWrite]);

    return (
        <ResizablePanelGroup direction="vertical" className="h-full w-full">
            <ResizablePanel minSize={10}>
                <div className="flex flex-row gap-2 p-2 items-center justify-between">
                    <h1 className="flex flex-row gap-2 p-2 items-center truncate">
                        <span className="text-2xl font-semibold">{editorState.current.node.nodeSettings.name}</span>
                        <span className="text-gray-500 font-medium capitalize">{editorState.current.node.nodeType}</span>
                    </h1>
                    <Button variant="ghost" size="icon" onClick={() => editorStateDispatch({ action: "delete", content: editorState.current.node.nodeId })}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                </div>
                {editorState.current.node.nodeType == "function" && (
                    <>
                    <div className="flex flex-row gap-2 p-2 items-center justify-between">
                        <span className="text-gray-500 font-medium capitalize">Arguments</span>
                        <span className="text-gray-500 font-medium capitalize">{editorState.current.node.nodeSettings.arguments}</span>
                    </div>
                    <div className="flex flex-row gap-2 p-2 items-center justify-between">
                        <span className="text-gray-500 font-medium capitalize">Return Type</span>
                    </div>
                    </>
                )}
                {editorState.current.node.nodeType == "variable" && (
                    <div className="flex flex-row gap-2 p-2 items-center justify-between">
                        <span className="text-gray-500 font-medium capitalize">Type</span>
                        <span className="text-gray-500 font-medium capitalize">{editorState.current.node.nodeSettings.type}</span>
                    </div>
                )}
            </ResizablePanel>
            <ResizableHandle />
            <ResizablePanel className="h-full" minSize={6}>
                <Tabs defaultValue="code" className="w-full h-full">
                    <TabsList className="w-full flex flex-row h-8 bg-black/10 dark:bg-white/10 rounded-none p-0">
                        <TabsTrigger value="settings" className="rounded-none w-full data-[state=active]:bg-black/10 data-[state=active]:dark:bg-white/10 text-black dark:text-white">Settings</TabsTrigger>
                        <TabsTrigger value="code" className="rounded-none w-full data-[state=active]:bg-black/10 data-[state=active]:dark:bg-white/10 text-black dark:text-white">Code</TabsTrigger>
                        <TabsTrigger value="flow" className="rounded-none w-full data-[state=active]:dark:bg-white/10 text-black dark:text-white">Flow</TabsTrigger>
                    </TabsList>
                    <TabsContent value="settings" className="h-full">Change your password here.</TabsContent>
                    <TabsContent value="code" className="h-full">
                        <div className="h-full w-full">
                            <Editor
                                className="shadow-transparent !z-0"
                                theme={theme == "dark" ? "nightowl" : "vs"}
                                options={{
                                    minimap: {
                                        enabled: false
                                    }
                                }}
                                language="typescript"
                                value={prefix + (editorState.current.code ?? "") + suffix}
                                onMount={monacoMount}
                            />
                        </div>
                    </TabsContent>
                    <TabsContent value="flow" className="h-full">
                        <div className="h-full w-full bg-black/10 dark:bg-white/10 rounded-md"></div>
                    </TabsContent>
                </Tabs>
            </ResizablePanel>
        </ResizablePanelGroup>
    );
}