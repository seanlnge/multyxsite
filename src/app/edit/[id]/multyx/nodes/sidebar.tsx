"use client";

import { Editor, Monaco, useMonaco } from "@monaco-editor/react";
import { type editor } from "monaco-editor";
import { MultyxTypeDeclaration } from "../../multyx";
import nightOwl from "../../nightowl.json";
import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { EditorState } from "../editor";
import { EditorStateDispatch } from "../editor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "~/app/components/ui/resizable";
import { Button } from "~/app/components/ui/button";
import { Trash2 } from "lucide-react";

// Sidebar component
export default function Sidebar({ editorState, editorStateDispatch }: { editorState: EditorState, editorStateDispatch: EditorStateDispatch }) {
    const [theme, setTheme] = useState("light"); // Theme of the editor
    const [prefix, setPrefix] = useState(""); // Prefix of the code
    const [suffix, setSuffix] = useState(""); // Suffix of the code
    const [columnTypeHint, setColumnTypeHint] = useState(0); // Type hint for the current column
    const monaco = useMonaco();
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

    // Combine the prefix, code, and suffix
    const code = useMemo(() => {
        return prefix + (editorState.current.code ?? "") + suffix;
    }, [prefix, suffix, editorState.current.code]);

    // Update the theme when the user toggles dark mode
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

    // Update the editor when opening new code
    useEffect(() => {
        if(editorState.opening) return;
        editorRef.current?.setValue(code);
    }, [editorState.opening]);

    // Update the prefix and suffix based on the node type
    useEffect(() => {
        const node = editorState.current.node;
        const addedCode: { prefix: string, suffix: string } = { prefix: "", suffix: "" };

        if(node.nodeType == "function") {
            addedCode.prefix = `function ${node.nodeSettings.name}(${node.nodeSettings.arguments}) {\n`;
            addedCode.suffix = "\n}";
            setColumnTypeHint(10);
        } else if(node.nodeType == "variable") {
            addedCode.prefix = `const ${node.nodeSettings.name} = `;
            addedCode.suffix = ";";
            setColumnTypeHint(7);
        } else if(node.nodeType == "event") {
            const parent = editorState.nodes[node.nodeSettings.parentId]!.node;
            addedCode.prefix = `${parent.nodeSettings.name}.on(${parent.nodeSettings.plugin}.Events.${node.nodeSettings.event}, ({ ${node.nodeSettings.arguments?.join(", ") ?? ""} }) => {\n`;
            addedCode.suffix = "\n});";
            setColumnTypeHint(0);
        }

        setPrefix(addedCode.prefix);
        setSuffix(addedCode.suffix);
        editorRef.current?.setValue(code);
    }, [editorState.current.node]);

    // Validate and update the code being edited
    const handleEditorChange = useCallback((value: string | undefined) => {
        if(value === undefined || value === code) return;
        const model = editorRef.current?.getModel();
        if(!model) return;

        const validPrefix = value.slice(0, prefix.length) == prefix;
        const validSuffix = value.slice(-suffix.length) == suffix;

        const getTypeHint = async() => {
            if(!model || !monaco || columnTypeHint == 0) return;

            const worker = await monaco.languages.typescript.getTypeScriptWorker();
            const client = await worker(model.uri);
            const position = model.getPositionAt(columnTypeHint);

            const info: { displayParts: { kind: string, text: string }[] } = await client.getQuickInfoAtPosition(
                model.uri.toString(), model.getOffsetAt(position)
            );

            if(info?.displayParts) {
                const last = info.displayParts.reduce((a, c, i) => c.text == ":" ? i : a, -1);
                const type = info.displayParts.slice(last+1).filter(x => x.text.trim() != "").map(x => x.text).join("");
                
                editorStateDispatch({
                    action: "type",
                    content: type
                });
            }
        }

        // Code is valid, send edit event to dispatch
        if(validPrefix && validSuffix) {
            editorStateDispatch({
                action: "edit",
                content: value.slice(prefix.length, -suffix.length)
            });

            if(Math.random() < 0.3) getTypeHint();
            return;
        }

        // Code is invalid, reset the code
        editorRef.current?.setValue(code);
        // Prefix is invalid
        if(validSuffix) {
            editorRef.current?.setPosition(
                model.getPositionAt(prefix.length)
            );
        }
        
        // Either ctrl+a and ctrl+x, or suffix is invalid
        else {
            editorRef.current?.setPosition(
                model.getPositionAt(editorState.current.code.length + prefix.length)
            );
        }
    }, [prefix, suffix, code, editorStateDispatch, columnTypeHint]);

    // Add multyx autofill and type definitions into editor
    const monacoMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        monaco.languages.typescript.javascriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        monaco.editor.setTheme(theme === "dark" ? "nightowl" : "vs");

        editorRef.current = editor;
    }

    // Render the sidebar
    return (
        <ResizablePanelGroup direction="vertical" className="h-full w-full">
            <ResizablePanel minSize={10}>
                <div className="flex flex-row gap-2 p-2 items-center justify-between">
                    <h1 className="flex flex-row gap-2 p-2 items-center truncate">
                        <span className="text-2xl font-semibold">
                            {editorState.current.node.nodeType == "function" && editorState.current.node.nodeSettings.name}
                            {editorState.current.node.nodeType == "variable" && editorState.current.node.nodeSettings.name}
                            {editorState.current.node.nodeType == "event" && `${editorState.nodes[editorState.current.node.nodeSettings.parentId]!.node.nodeSettings.name} → ${editorState.current.node.nodeSettings.event}`}
                            {editorState.current.node.nodeType == "plugin" && editorState.current.node.nodeSettings.name}
                            {editorState.current.node.nodeType == "trigger" && editorState.current.node.nodeSettings.name}
                        </span>
                        <span className="text-gray-500 font-medium capitalize">{editorState.current.node.nodeType}</span>
                    </h1>
                    <Button variant="ghost" size="icon" onClick={() => editorStateDispatch({ action: "delete", content: editorState.current.node.nodeId })}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                </div>
                {editorState.current.node.nodeType == "function" && (
                    <div className="flex flex-row gap-2 p-2 items-center justify-between">
                        <span className="text-gray-500 font-medium">Returns <span className="text-m-accent">{editorState.current.node.nodeSettings.returnType}</span></span>
                    </div>
                )}
                {editorState.current.node.nodeType == "variable" && (
                    <div className="flex flex-row gap-2 p-2 items-center justify-between">
                        <span className="text-gray-500 font-medium ">Returns <span className="text-m-accent">{editorState.current.node.nodeSettings.type}</span></span>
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
                                onChange={handleEditorChange}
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