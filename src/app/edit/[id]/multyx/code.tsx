"use client";

import { Editor, Monaco } from "@monaco-editor/react";
import { type editor } from "monaco-editor";
import { MultyxTypeDeclaration } from "../multyx";
import nightOwl from "../nightowl.json";
import { useEffect, useState, useRef } from "react";
import { EditorState, EditorStateAPI } from "./editor";
import { Button } from "~/app/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { WorkspaceNode } from "~/server/db/schema";
import { Badge } from "~/app/components/ui/badge";
import { WorkspaceTriggerCondition } from "~/lib/templates";

type ScopeItem = {
    name: string;
    typeString: string;
    colorString?: string;
}

function ScopeItem({ item }: { item: ScopeItem }) {
    return <Badge variant="default" className="text-sm font-mono flex flex-row items-center gap-1 bg-gray-900 hover:bg-gray-500/20 cursor-pointer">
        <span className="text-white font-medium">{item.name}:</span>
        <span className={`${item.colorString ?? ""} font-bold`}>{item.typeString}</span>
    </Badge>;
}

function generateScopeItems(codeUuid: string, nodeUuid: string, nodes: { [key: string]: WorkspaceNode }) {
    const node = nodes[nodeUuid];
    if(!node) return [];
    const items: ScopeItem[] = [];

    const interactiveScopeItems = (node: WorkspaceNode<"interactive">): ScopeItem[] => {
        const scopeItemList: ScopeItem[] = [{
            name: "this",
            typeString: "Interactive",
            colorString: "text-green-500"
        }, {
            name: "clients",
            typeString: "Client[]",
            colorString: "text-yellow-500"
        }];

        // Find the method that the code is in
        const method = Object.keys(node.node.methods).find(method =>
            node.node.methods[method as keyof typeof node.node.methods] === codeUuid
        ) as keyof typeof node.node.methods;
        if(!method) return scopeItemList;

        // Add the client to the scope if the method is join or leave
        if(method == "join" || method == "leave") {
            scopeItemList.push({
                name: "client",
                typeString: "Client",
                colorString: "text-yellow-500"
            });
        }

        return scopeItemList;
    };

    const triggerScopeItems = (node: WorkspaceNode<"trigger">): ScopeItem[] => {
        const scopeItemUuidSet = new Set<string>();
        const scopeItemList: ScopeItem[] = [];

        const getRecursiveScopeItems = (condition: WorkspaceTriggerCondition) => {
            const conditionNode = nodes[condition.uuid];
            if(!conditionNode) return;

            // Add the condition node to the scope if it hasn't been added yet
            if(!scopeItemUuidSet.has(conditionNode.nodeId)) {
                scopeItemUuidSet.add(conditionNode.nodeId);
                scopeItemList.push({
                    name: conditionNode.nodeName,
                    typeString: condition.state,
                    colorString: condition.positive ? "text-green-500" : "text-red-500"
                });
            };

            // Recursively add the scope items of the condition nodes
            if(condition.and) getRecursiveScopeItems(condition.and);
            if(condition.or) getRecursiveScopeItems(condition.or);
        }
        getRecursiveScopeItems(node.node.condition)

        return [
            {
                name: "this",
                typeString: "Trigger",
                colorString: "text-red-500"
            },
            ...scopeItemList
        ];
    };

    const functionScopeItems = (node: WorkspaceNode<"function">): ScopeItem[] => {
        return [
            {
                name: "this",
                typeString: "Function",
                colorString: "text-blue-500"
            },
            ...node.node.parameters.map(parameter => ({
                name: parameter.name,
                typeString: parameter.typeString,
                colorString: "text-blue-500"
            }))
        ];
    }
    
    if(node.nodeType === "function") items.push(...functionScopeItems(node as WorkspaceNode<"function">))
    else if(node.nodeType === "interactive") items.push(...interactiveScopeItems(node as WorkspaceNode<"interactive">))
    else if(node.nodeType === "trigger") items.push(...triggerScopeItems(node as WorkspaceNode<"trigger">))

    items.push({
        name: "multyx",
        typeString: "Multyx",
        colorString: "text-purple-500"
    });

    return items;
}

// Sidebar component
export default function CodeEditor({ state, editor }: { state: EditorState, editor: EditorStateAPI }) {
    const [theme, setTheme] = useState("light"); // Theme of the editor
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);

    // Update the theme when the user toggles dark mode
    useEffect(() => {
        setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");

        const observer = new MutationObserver(() => {
            if(document.documentElement.classList.contains("dark")) {
                setTheme("dark");
            } else {
                setTheme("light");
            }
        });
        observer.observe(document.documentElement, { attributes: true });
    }, [theme]);

    useEffect(() => {
        if(!state.currentCode) return;
        // Find the UUID for the current code and load it
        const codeUuid = Object.keys(state.codes).find(uuid => state.codes[uuid] === state.currentCode) ?? "";
        if (codeUuid && !state.currentCode.code) {
            editor.openCode(codeUuid);
        }

        // Update the scope items
        setScopeItems(generateScopeItems(codeUuid, state.currentCode.fromNode, state.nodes));
    }, [state.currentCode, state.codes]);


    // Add multyx autofill and type definitions into editor
    const monacoMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'inmemory://model/multyx.d.ts');
        monaco.editor.defineTheme('nightowl', nightOwl as any);
        monaco.editor.setTheme(theme === "dark" ? "nightowl" : "vs");

        editorRef.current = editor;
    }

    // Render the sidebar
    return (<div className="h-full w-full flex flex-col gap-0">
        {/* Display the variables in scope */}
        <div className="w-full h-10 bg-m-primary-light/20 border-b border-m-primary-light/50">
            <div className="flex flex-row items-center justify-between w-full h-full">
                <div className="flex flex-row items-center gap-2 px-2">
                    {
                        scopeItems.map((scopeItem, index) => (
                            <ScopeItem key={index} item={scopeItem} />
                        ))
                    }
                </div>
            </div>
        </div>

        {/* Display the code editor */}
        {state.currentCode ? (<Editor
            className="shadow-transparent !z-0 flex-1 w-full h-full"
            theme={theme == "dark" ? "nightowl" : "vs"}
            options={{
                minimap: {
                    enabled: false
                }
            }}
            language="typescript"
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
    </div>);
}