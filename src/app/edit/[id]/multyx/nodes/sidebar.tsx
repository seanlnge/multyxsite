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

// @ts-ignore
import { constrainedEditor } from 'constrained-editor-plugin';

export default function Sidebar({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    if(!editorState.current.node) return <div>No node selected</div>;

    const [theme, setTheme] = useState("light");
    const [prefix, setPrefix] = useState("");
    const [suffix, setSuffix] = useState("");
    const [code, setCode] = useState("");
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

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

    const validate = useCallback((code: string) => {
        if(code.slice(0, prefix.length) != prefix) return false;
        if(code.slice(-suffix.length) != suffix) return false;
        return true;
    }, [prefix, suffix]);

    useEffect(() => {
        if(editorState.opening) return;
        setCode(prefix + (editorState.current.code ?? "") + suffix);
    }, [editorState.opening]);

    // Update the prefix and suffix based on the node type
    useEffect(() => {
        const node = editorState.current.node;
        const addedCode: { prefix: string, suffix: string } = { prefix: "", suffix: "" };

        if(node.nodeType == "function") {
            addedCode.prefix = `function ${node.nodeSettings.name}(${node.nodeSettings.arguments}) {\n`;
            addedCode.suffix = "\n}";
        } else if(node.nodeType == "variable") {
            addedCode.prefix = `const ${node.nodeSettings.name} = `;
            addedCode.suffix = ";";
        }

        setPrefix(addedCode.prefix);
        setSuffix(addedCode.suffix);
        setCode(addedCode.prefix + (editorState.current.code ?? "") + addedCode.suffix);
/* 
        const code = editorState.current.code ?? "";
        const prefixLines = addedCode.prefix.split("\n");
        const codeLines = code.split("\n");
        const startLine = prefixLines.length;
        const startColumn = prefixLines.slice(-1)[0]!.length+1;
        const endLine = startLine + codeLines.length;
        const addedEndLine = codeLines.slice(-1)[0]!.length+1;
        const endColumn = startLine == endLine ? startColumn + addedEndLine : addedEndLine;

        setPrefix(addedCode.prefix);
        setSuffix(addedCode.suffix);

        if(!editorRef.current) return;
        const model = editorRef.current.getModel();

        // Set the value of the model
        model?.setValue(addedCode.prefix + code + addedCode.suffix);
        console.log(addedCode.prefix + code + addedCode.suffix);
        console.log(startLine, startColumn, endLine, endColumn);

        // Add restrictions to the model
        // @ts-ignore (constrained-editor-plugin adds method to model)
        model?.updateRestrictions([{
            range: [startLine, startColumn, endLine, endColumn],
            allowMultiline: true,
            label: 'definition'
        }]); */
    }, [editorState.current.node]);

    

    // Add multyx autofill and type definitions into editor
    const monacoMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        monaco.languages.typescript.javascriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        monaco.editor.setTheme(theme === "dark" ? "nightowl" : "vs");

        editorRef.current = editor;
        const constrainedInstance = constrainedEditor(monaco);
        constrainedInstance.initializeIn(editor);
        const model = editor.getModel();

        // Have to add this line otherwise it doesn't initialize
        constrainedInstance.addRestrictionsTo(model, [{
            range: [1, 1, 1, 1],
            allowMultiline: true,
            validate,
            label: "definition"
        }]);

        /* editor.onDidChangeModelContent(_ => {
            const model = editor.getModel();
            editorStateDispatch({
                action: "edit",
            
                // @ts-ignore (constrained-editor-plugin adds method to model)
                content: model?.getValueInEditableRanges()?.definition ?? ""
            });
        }); */
    }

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
                                value={code}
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