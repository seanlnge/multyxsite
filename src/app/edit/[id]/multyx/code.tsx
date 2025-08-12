"use client";

import { Editor, Monaco } from "@monaco-editor/react";
import { type editor, type IDisposable } from "monaco-editor";
import { MultyxTypeDeclaration } from "../multyx";
import nightOwl from "../nightowl.json";
import { useEffect, useState, useRef } from "react";
import { EditorState, EditorStateAPI, WorkspaceCode } from "./reducer/types";
import { WorkspaceNode } from "~/server/db/schema";
import { Badge } from "~/app/components/ui/badge";
import { type WorkspaceTriggerCondition } from "~/lib/types";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { MultyxTypeToColor } from "./utils";
import { Separator } from "~/app/components/ui/separator";
import { Button } from "~/app/components/ui/button";
import { PlusIcon, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/app/components/ui/dialog";
import { Input } from "~/app/components/ui/input";
import { useEditor } from "./reducer/provider";

type ScopeItem = {
    name: string;
    typeString: string;
    colorString?: string;
    uuid?: string;
}

function ScopeItem({ 
    item, 
    onRemove, 
    isRemovable 
}: { 
    item: ScopeItem; 
    onRemove?: () => void; 
    isRemovable?: boolean; 
}) {
    return (
        <Badge variant="default" className="text-sm font-mono flex flex-row items-center gap-1 bg-gray-900 hover:bg-gray-500/20 cursor-pointer">
            <span className="text-white font-medium">{item.name}:</span>
            <span className={`${item.colorString ?? ""} font-bold`}>{item.typeString}</span>
            {isRemovable && onRemove && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-red-500/20 ml-1"
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove();
                    }}
                >
                    <X className="w-3 h-3 text-red-400 hover:text-red-300" />
                </Button>
            )}
        </Badge>
    );
}

function generateScopeItems(codeUuid: string, nodeUuid: string, nodes: { [key: string]: WorkspaceNode }, currentCode?: WorkspaceCode) {
    const node = nodes[nodeUuid];
    if(!node) return [];
    const items: ScopeItem[] = [];

    const interactiveScopeItems = (node: WorkspaceNode<"interactive">): ScopeItem[] => {
        const scopeItemList: ScopeItem[] = [{
            name: "current",
            typeString: "Interactive",
            colorString: MultyxTypeToColor("Interactive", ["text"])
        }, {
            name: "clients",
            typeString: "Client[]",
            colorString: MultyxTypeToColor("Client", ["text"])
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
                colorString: MultyxTypeToColor("Trigger", ["text"])
            },
            ...scopeItemList
        ];
    };

    const functionScopeItems = (node: WorkspaceNode<"function">): ScopeItem[] => {
        return [
            {
                name: "current",
                typeString: "Function",
                colorString: MultyxTypeToColor("Function", ["text"])
            },
            ...node.node.parameters.map(parameter => ({
                name: parameter.name,
                typeString: parameter.typeString,
                colorString: MultyxTypeToColor("Function", ["text"])
            }))
        ];
    }

    const spaceScopeItems = (node: WorkspaceNode<"space">): ScopeItem[] => {
        return [
            {
                name: node.nodeName.replaceAll(" ", "_"),
                typeString: "Space",
                colorString: MultyxTypeToColor("Space", ["text"])
            }
        ];
    }
    
    if(node.nodeType === "function") items.push(...functionScopeItems(node as WorkspaceNode<"function">))
    else if(node.nodeType === "interactive") items.push(...interactiveScopeItems(node as WorkspaceNode<"interactive">))
    else if(node.nodeType === "trigger") items.push(...triggerScopeItems(node as WorkspaceNode<"trigger">))
    else if(node.nodeType === "space") items.push(...spaceScopeItems(node as WorkspaceNode<"space">))

    // Add references from the node's code
    if (node.nodeType === "function" || node.nodeType === "trigger" || node.nodeType === "space") {
        let code;
        if (node.nodeType === "function") {
            code = (node as WorkspaceNode<"function">).node.code;
        } else if (node.nodeType === "trigger") {
            code = (node as WorkspaceNode<"trigger">).node.code;
        } else if (node.nodeType === "space") {
            code = (node as WorkspaceNode<"space">).node.code;
        }
        
        if (code) {
            code.references.forEach((referenceId: string) => {
                const referencedNode = nodes[referenceId];
                if (referencedNode) {
                    items.push({
                        name: referencedNode.nodeName.replaceAll(" ", "_"),
                        typeString: referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1),
                        colorString: MultyxTypeToColor(referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1), ["text"]),
                        uuid: referencedNode.nodeId
                    });
                }
            });
        }
    } else if (node.nodeType === "interactive") {
        // For interactive nodes, check references from all events
        const interactiveNode = node as WorkspaceNode<"interactive">;
        const allEventCodes = [
            interactiveNode.node.events.initialize,
            interactiveNode.node.events.join,
            interactiveNode.node.events.leave,
            interactiveNode.node.events.update
        ];
        
        allEventCodes.forEach(eventCode => {
            eventCode.references.forEach((referenceId: string) => {
                const referencedNode = nodes[referenceId];
                if (referencedNode) {
                    items.push({
                        name: referencedNode.nodeName.replaceAll(" ", "_"),
                        typeString: referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1),
                        colorString: MultyxTypeToColor(referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1), ["text"]),
                        uuid: referencedNode.nodeId
                    });
                }
            });
        });
    }

    items.push({
        name: "multyx",
        typeString: "Multyx",
        colorString: MultyxTypeToColor("Multyx", ["text"])
    });

    // Add referenced nodes from the code object
    if (currentCode?.references) {
        currentCode.references.forEach(nodeId => {
            const referencedNode = nodes[nodeId];
            if (referencedNode) {
                items.push({
                    name: referencedNode.nodeName,
                    typeString: referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1),
                    colorString: MultyxTypeToColor(referencedNode.nodeType.charAt(0).toUpperCase() + referencedNode.nodeType.slice(1), ["text"]),
                    uuid: referencedNode.nodeId
                });
            }
        });
    }

    return items;
}

function buildDeclarationString(scopeItems: ScopeItem[], nodes: { [key: string]: WorkspaceNode }) {
    return "import * as Multyx from 'multyx/src/index';\ndeclare global {\n" + scopeItems.map(scopeItem => {
        let typeString = scopeItem.typeString;

        if(typeString == "Client") return `\tconst ${scopeItem.name}: Multyx.Client;`;
        if(typeString == "Client[]") return `\tconst ${scopeItem.name}: Multyx.Client[];`;
        if(typeString == "Interactive") return `\tconst ${scopeItem.name}: Multyx.MultyxTeam;`;
        if(typeString == "Trigger") return `\tconst ${scopeItem.name}: (() => void) => void;`;
        if(typeString == "Space") return `\tconst ${scopeItem.name}: Multyx.Space;`;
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

export default function CodeEditor() {
    const { state, editor } = useEditor();
    const darkModeRef = useRef(false); // Theme of the editor
    const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
    const disposableRef = useRef<IDisposable | null>(null);
    const monacoRef = useRef<Monaco | null>(null);
    const [scopeItems, setScopeItems] = useState<ScopeItem[]>([]);
    const [isAddNodesDialogOpen, setIsAddNodesDialogOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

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
        const scopeItems = generateScopeItems(codeUuid, state.currentCode.fromNode, state.nodes, currentCode);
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

    // Update the scope items if parameters change in the function node
    const currentNodeParamsRef = useRef<{ name: string; typeString: string; }[]>([]);
    useEffect(() => {
        // Only update scopeItems if the current node is a WorkspaceNode<"function">
        if (state.currentNode?.nodeType === "function") {
            const codeUuid = state.currentCode?.uuid ?? "";
            // Get the current code from state.codes to ensure we have the latest version
            const currentCode = state.codes[codeUuid];
            
            const newScopeItems = generateScopeItems(
                codeUuid,
                state.currentNode.nodeId,
                state.nodes,
                currentCode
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
                            onClick={() => setIsAddNodesDialogOpen(true)}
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
        <Dialog open={isAddNodesDialogOpen} onOpenChange={setIsAddNodesDialogOpen}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Add Nodes to Scope</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                            placeholder="Search nodes..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    
                    {/* Nodes List */}
                    <ScrollArea className="h-64">
                        <div className="space-y-2">
                            {Object.values(state.nodes)
                                .filter(node => 
                                    node.nodeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                    node.nodeType.toLowerCase().includes(searchQuery.toLowerCase())
                                )
                                .map((node) => (
                                    <div
                                        key={node.nodeId}
                                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                                        onClick={() => {
                                            // Add the node to scope items
                                            const newScopeItem: ScopeItem = {
                                                name: node.nodeName,
                                                typeString: node.nodeType,
                                                colorString: MultyxTypeToColor(node.nodeType, ["text"]),
                                                uuid: node.nodeId
                                            };
                                            setScopeItems(prev => [...prev, newScopeItem]);
                                            
                                            // Add the node reference to the code object
                                            if (state.currentCode) {
                                                editor.addCodeReference(state.currentCode.uuid, node.nodeId);
                                            }
                                            
                                            setIsAddNodesDialogOpen(false);
                                            setSearchQuery("");
                                        }}
                                    >
                                        <div className="flex items-center gap-2">
                                            <Badge 
                                                variant="default" 
                                                className={`text-xs ${MultyxTypeToColor(node.nodeType, ["bg"])}`}
                                            >
                                                {node.nodeType}
                                            </Badge>
                                            <span className="font-medium">{node.nodeName}</span>
                                        </div>
                                        <PlusIcon className="w-4 h-4 text-gray-400" />
                                    </div>
                                ))}
                        </div>
                    </ScrollArea>
                </div>
            </DialogContent>
        </Dialog>
    </div>);
}