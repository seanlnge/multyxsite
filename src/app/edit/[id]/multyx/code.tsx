"use client";

import { Editor, Monaco } from "@monaco-editor/react";
import { type editor, type IDisposable } from "monaco-editor";
import { MultyxTypeDeclaration } from "../multyx";
import nightOwl from "../nightowl.json";
import { useEffect, useState, useRef } from "react";
import { EditorState, EditorStateAPI } from "./reducer/types";
import { WorkspaceNode } from "~/server/db/schema";
import { Badge } from "~/app/components/ui/badge";
import { WorkspaceTriggerCondition } from "~/lib/templates";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { TypeToColor } from "./utils";

type ScopeItem = {
    name: string;
    typeString: string;
    colorString?: string;
    uuid?: string;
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
            name: "current",
            typeString: "Interactive",
            colorString: TypeToColor("Interactive", ["text"])
        }, {
            name: "clients",
            typeString: "Client[]",
            colorString: TypeToColor("Client", ["text"])
        }];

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
                name: "current",
                typeString: "Trigger",
                colorString: TypeToColor("Trigger", ["text"])
            },
            ...scopeItemList
        ];
    };

    const functionScopeItems = (node: WorkspaceNode<"function">): ScopeItem[] => {
        return [
            {
                name: "current",
                typeString: "Function",
                colorString: TypeToColor("Function", ["text"])
            },
            ...node.node.parameters.map(parameter => ({
                name: parameter.name,
                typeString: parameter.typeString,
                colorString: TypeToColor("Function", ["text"])
            }))
        ];
    }
    
    if(node.nodeType === "function") items.push(...functionScopeItems(node as WorkspaceNode<"function">))
    else if(node.nodeType === "interactive") items.push(...interactiveScopeItems(node as WorkspaceNode<"interactive">))
    else if(node.nodeType === "trigger") items.push(...triggerScopeItems(node as WorkspaceNode<"trigger">))

    // Add references from the node's code
    if (node.nodeType === "function" || node.nodeType === "trigger" || node.nodeType === "interactive") {
        let code;
        if (node.nodeType === "function") {
            code = (node as WorkspaceNode<"function">).node.code;
        } else if (node.nodeType === "trigger") {
            code = (node as WorkspaceNode<"trigger">).node.code;
        } else if (node.nodeType === "interactive") {
            code = (node as WorkspaceNode<"interactive">).node.code;
        }
        
        if (code) {
            code.references.forEach((referenceId) => {
                const referencedNode = nodes[referenceId];
                if (referencedNode) {
                    items.push({
                        name: referencedNode.nodeName.replaceAll(" ", "_"),
                        typeString: referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1),
                        colorString: TypeToColor(referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1), ["text"]),
                        uuid: referencedNode.nodeId
                    });
                }
            });
        }
    }

    items.push({
        name: "multyx",
        typeString: "Multyx",
        colorString: TypeToColor("Multyx", ["text"])
    });

    return items;
}

function buildDeclarationString(scopeItems: ScopeItem[], nodes: { [key: string]: WorkspaceNode }) {
    return "import * as Multyx from 'multyx/src/index';\ndeclare global {\n" + scopeItems.map(scopeItem => {
        let typeString = scopeItem.typeString;

        if(typeString == "Client") return `\tconst ${scopeItem.name}: Multyx.Client;`;
        if(typeString == "Client[]") return `\tconst ${scopeItem.name}: Multyx.Client[];`;
        if(typeString == "Interactive") return `\tconst ${scopeItem.name}: Multyx.MultyxTeam;`;
        if(typeString == "Trigger") return `\tconst ${scopeItem.name}: (() => void) => void;`;
        if(typeString == "Function") {
            // Find the function node using the UUID
            const functionNode = scopeItem.uuid ? nodes[scopeItem.uuid] as WorkspaceNode<"function"> | undefined : undefined;
            
            if (functionNode && functionNode.nodeType === "function") {
                // Build function signature using the node's parameters
                const paramString = functionNode.node.parameters
                    .map(param => `${param.name}: ${param.typeString}`)
                    .join(", ");
                return `\tconst ${scopeItem.name}: (${paramString}) => any;`;
            }
            // Fallback to default function signature if node not found
            return `\tconst ${scopeItem.name}: (b: number) => any;`;
        }
        if(typeString == "Multyx") return `\tconst multyx: Multyx.MultyxServer;`;
        return `\tconst ${scopeItem.name}: any;`;
    }).join("\n") + "\n}\nexport {};";
}

export default function CodeEditor({ state, editor }: { state: EditorState, editor: EditorStateAPI }) {
    const darkModeRef = useRef(false); // Theme of the editor
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const disposableRef = useRef<IDisposable | null>(null);
    const monacoRef = useRef<Monaco | null>(null);
    const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);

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
        const codeUuid = Object.keys(state.codes).find(uuid => state.codes[uuid] === state.currentCode) ?? "";
        if (codeUuid && !state.currentCode.code) editor.openCode(codeUuid);

        // Update the scope items
        const scopeItems = generateScopeItems(codeUuid, state.currentCode.fromNode, state.nodes);
        setScopeItems(scopeItems);
    }, [state.currentCode, state.codes, monacoRef.current]);

    // Add scope item references to the editor
    useEffect(() => {
        if(!monacoRef.current) return;
        disposableRef.current?.dispose();
        const declarationString = buildDeclarationString(scopeItems, state.nodes);
        console.log(declarationString);
        const disposable = monacoRef.current?.languages.typescript.typescriptDefaults.addExtraLib(declarationString, 'file:///globals.d.ts');
        if(disposable) disposableRef.current = disposable;
    }, [scopeItems, state.currentNode]);

    // Update the scope items if parameters change in the function node
    const currentNodeParamsRef = useRef<{ name: string; typeString: string; }[]>([]);
    useEffect(() => {
        // Only update scopeItems if the current node is a WorkspaceNode<"function">
        if (state.currentNode?.nodeType === "function") {
            const codeUuid = state.currentCode?.uuid ?? "";
            const newScopeItems = generateScopeItems(
                codeUuid,
                state.currentNode.nodeId,
                state.nodes
            );
            setScopeItems(newScopeItems);
        }
    }, [currentNodeParamsRef.current, state.currentNode, state.currentCode, state.nodes]);

    // Update the current node parameters
    useEffect(() => {
        if(state.currentNode?.nodeType === "function") {
            currentNodeParamsRef.current = (state.currentNode as WorkspaceNode<"function">).node.parameters;
        } else {
            currentNodeParamsRef.current = [];
        }
    }, [state.currentNode]);

    // When the editor is mounted, add multyx autofill and type definitions
    const monacoMount = (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => {
        // Add multyx type definitions
        monaco.languages.typescript.typescriptDefaults.addExtraLib(MultyxTypeDeclaration, 'file:///multyx.d.ts');

        // Ignore the "return outside function" error TS1108
        monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({ diagnosticCodesToIgnore: [1108] });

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
                            scopeItems.map((scopeItem, index) => (
                                <ScopeItem key={index} item={scopeItem} />
                            ))
                        }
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