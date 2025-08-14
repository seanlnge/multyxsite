"use client";

import { Editor, Monaco } from "@monaco-editor/react";
import { type editor, type IDisposable } from "monaco-editor";
import { MultyxTypeDeclaration } from "../../multyx";
import nightOwl from "../../nightowl.json";
import { useEffect, useState, useRef } from "react";
import { Badge } from "~/app/components/ui/badge";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { MultyxTypeToColor, variableName } from "../utils";
import { Button } from "~/app/components/ui/button";
import { PlusIcon, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { Input } from "~/app/components/ui/input";
import { useEditor } from "../reducer/provider";
import { ScopeItem, generateScopeItems, buildDeclarationString } from "./scope";
import { AddScopeItemsDialog } from "./addscope";

export default function CodeEditor() {
    const { state, editor } = useEditor();
    const darkModeRef = useRef(false); // Theme of the editor
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const disposableRef = useRef<IDisposable | null>(null);
    const monacoRef = useRef<Monaco | null>(null);
    const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);
    const [addNodesDialogOpen, setAddNodesDialogOpen] = useState(false);

    // Update the theme when the user toggles dark mode
    useEffect(() => {
        const observer = new MutationObserver(() => {
            darkModeRef.current = document.documentElement.classList.contains("dark");
            editorRef.current?.updateOptions({
                theme: darkModeRef.current ? "nightowl" : "vs"
            });
        });
        observer.observe(document.documentElement, { attributes: true });
    }, []);

    // When file is changing, update the current code and scope items
    useEffect(() => {
        if(!state.currentCode) {
            setScopeItems([]);
            return;
        }

        // Find the UUID for the current code and load it
        const codeUuid = state.currentCode?.uuid ?? "";
        if (codeUuid && !state.currentCode.code) editor.openCode(codeUuid);

        // Get the current code from state.codes to ensure we have the latest version
        const currentCode = state.codes[codeUuid];
        
        // Update the scope items
        const scopeItems = generateScopeItems(state.currentCode.fromNode, state.nodes, currentCode);
        setScopeItems(scopeItems);
    }, [state.currentCode?.uuid, state.codes, state.nodes, monacoRef.current]);

    // Add scope item references to the editor
    useEffect(() => {
        if(!monacoRef.current) return;
        disposableRef.current?.dispose();
        const declarationString = buildDeclarationString(scopeItems, state.nodes);
        console.log(declarationString);
        const disposable = monacoRef.current?.languages.typescript.typescriptDefaults.addExtraLib(declarationString, 'file:///globals.d.ts');
        if(disposable) disposableRef.current = disposable;
    }, [scopeItems, state.currentNode]);

    useEffect(() => {
        if(!state.currentNode) return;

        const codeUuid = state.currentCode?.uuid ?? "";
        // Get the current code from state.codes to ensure we have the latest version
        const currentCode = state.codes[codeUuid];
        
        const newScopeItems = generateScopeItems(
            state.currentNode.nodeId,
            state.nodes,
            currentCode
        );
        setScopeItems(newScopeItems);
    }, [state.currentNode, state.nodes]);

    // When the editor is mounted, add multyx autofill and type definitions
    const monacoMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        // Add multyx type definitions
        if(state.currentCode?.language == "ts") monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'file:///multyx.d.ts');

        // Ignore the "return outside function" error TS1108
        if(state.currentCode?.language == "ts") monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ diagnosticCodesToIgnore: [1108] });

        // Set the theme
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        darkModeRef.current = document.documentElement.classList.contains("dark");
        monaco.editor.setTheme(darkModeRef.current ? "nightowl" : "vs");
        
        // Store monaco and editor references for useEffects above
        monacoRef.current = monaco;
        editorRef.current = editor;
    }

    // Render the sidebar
    return (<div className="h-full w-full flex flex-col gap-0">
        {/* Display the variables in scope */}
        <div className="w-full h-10 bg-m-primary-light/20 border-b border-m-primary-light/50">
            <div className="flex flex-row items-center justify-between w-full h-full">
                <ScrollArea className="w-full">
                    <div className="flex flex-row items-center gap-2 px-2">
                        {
                            scopeItems.map((scopeItem, index) => {
                                // Check if this item is removable (has uuid and is in references)
                                const isRemovable = Boolean(scopeItem.uuid && state.currentCode?.references?.includes(scopeItem.uuid));
                                
                                return (
                                    <ScopeItem 
                                        key={index} 
                                        item={scopeItem} 
                                        isRemovable={isRemovable}
                                        onRemove={isRemovable ? () => {
                                            // Remove from scope items
                                            setScopeItems(prev => prev.filter((_, i) => i !== index));
                                            
                                            // Remove from code references
                                            if (state.currentCode && scopeItem.uuid) {
                                                editor.removeCodeReference(state.currentCode.uuid, scopeItem.uuid);
                                            }
                                        } : undefined}
                                    />
                                );
                            })
                        }
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="hover:bg-m-primary-light/20"
                            onClick={() => setAddNodesDialogOpen(true)}
                        >
                            <PlusIcon className="w-3 h-3" />
                        </Button>
                    </div>
                    <ScrollBar orientation="horizontal" />
                </ScrollArea>
            </div>
        </div>

        {/* Display the code editor */}
        {state.currentCode ? (<Editor
            className="shadow-transparent !z-0 flex-1 w-full h-full"
            theme={darkModeRef.current ? "nightowl" : "vs"}
            options={{
                minimap: {
                    enabled: false
                }
            }}
            language={state.currentCode?.language == "ts" ? "typescript" : state.currentCode?.language == "js" ? "javascript" : state.currentCode?.language == "html" ? "html" : "css"}
            value={state.currentCode?.code ?? ""}
            onMount={monacoMount}
            onChange={code => {
                if (state.currentCode) {
                    const codeUuid = Object.keys(state.codes).find(uuid => state.codes[uuid] === state.currentCode);
                    if (codeUuid && code) {
                        editor.edit(codeUuid, code);
                    }
                }
            }}
        />) : (<div className="flex flex-col items-center justify-center h-full w-full">
            <h1 className="text-2xl font-bold">No code selected</h1>
            <p className="text-sm text-gray-500">Select a code to edit</p>
        </div>)}

        {/* Add Nodes to Scope Dialog */}
        <AddScopeItemsDialog
            isOpen={addNodesDialogOpen}
            setIsOpen={setAddNodesDialogOpen}
            scopeItems={scopeItems}
            setScopeItems={setScopeItems}
        />
    </div>);
}