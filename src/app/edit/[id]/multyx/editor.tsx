"use client";

import { Workspace, WorkspaceNode } from "~/server/db/schema";
import { useEffect, useReducer, useCallback } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ListView from "./views/listview";
import GraphView from "./views/graphview";
import TableView from "./views/tableview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";
import CodeEditor from "./code";
import Modal from "./modals/modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { WorkspaceFunction, WorkspaceInteractive } from "~/lib/templates";
import { WorkspaceTrigger } from "~/lib/templates";
import { Button } from "~/app/components/ui/button";
import { ChevronRight } from "lucide-react";

type WorkspaceCode = {
    code: string | null;
    initialCode: string | null;
    url: string;
    fromNode: string;
    persistent: boolean;
}

export type EditorState = {
    gameId: number;

    nodes: { [key: string]: WorkspaceNode };
    codes: { [key: string]: WorkspaceCode }; // uuid to code

    openCodes: Set<string>; // uuids of codes that are open
    currentCode: WorkspaceCode | undefined; // the active code
    openNodes: Set<string>; // uuids of nodes that are open
    currentNode: WorkspaceNode | undefined; // the active node

    modalOpen: boolean;

    saving: boolean; // true if going through saving logic / requests
    opening: boolean; // true if opening a file and sending requests

    cameraX: number; // x position of camera
    cameraY: number; // y position of camera
    cameraZoom: number; // zoom level of camera

    nodeView: "list" | "graph" | "table"; // view of nodes

    error?: string;
    success?: string;
};

// Type for the new class-like API
export type EditorStateAPI = {
    // State getters
    getState: () => EditorState;
    getCurrentNode: () => WorkspaceNode | undefined;
    getCurrentCode: () => WorkspaceCode | undefined;
    
    // Simple actions
    clear: () => void;
    error: (message?: string) => void;
    success: (message?: string) => void;
    save: () => void;
    saved: () => void;
    collapse: (value: boolean) => void;
    
    // Node actions
    openNode: (nodeId?: string) => void;
    delete: (nodeId: string) => void;
    
    // Code actions
    edit: (codeUuid: string, code: string) => void;
    openCode: (codeUuid: string) => void;
    load: (codeUuid: string, callback?: () => void) => Promise<void>;
    
    // Camera actions
    setCamera: (x: number, y: number, zoom: number) => void;
    
    // View actions
    setNodeView: (view: "list" | "graph" | "table") => void;
    
    // Trigger actions
    updateTriggerCondition: (nodeId: string, conditionPath: string[], uuid: string, state: string) => void;
};

// Internal dispatch action types
type EditorAction = 
    | { type: "clear" }
    | { type: "error"; payload?: string }
    | { type: "success"; payload?: string }
    | { type: "save" }
    | { type: "saved" }
    | { type: "edit"; payload: { codeUuid: string; code: string } }
    | { type: "loaded"; payload: { codeUuid: string; code: string } }
    | { type: "delete"; payload: string }
    | { type: "openNode"; payload?: string }
    | { type: "openCode"; payload: string }
    | { type: "collapse"; payload: boolean }
    | { type: "setCamera"; payload: { x: number; y: number; zoom: number } }
    | { type: "setNodeView"; payload: "list" | "graph" | "table" }
    | { type: "updateTriggerCondition"; payload: { nodeId: string; conditionPath: string[]; uuid: string; state: string } };

// Internal reducer function
function editorReducer(state: EditorState, action: EditorAction): EditorState {
    console.log(action.type);

    switch (action.type) {
        case "clear":
            return { ...state, error: undefined, success: undefined };
        
        case "error":
            return { ...state, error: action.payload ?? "There was an error with that request" };
        
        case "success":
            return { ...state, success: action.payload ?? "Successfully completed request" };
        
        case "save":
            return { ...state, saving: true };
        
        case "saved":
            return { ...state, saving: false, success: "Your code was saved successfully" };
        
        case "edit": {
            const { codeUuid, code } = action.payload;
            if (!state.codes[codeUuid]) return state;

            state.codes[codeUuid].code = code;
            return { ...state };
        }
        
        case "loaded": {
            const { codeUuid, code } = action.payload;
            const codeObject = state.codes[codeUuid];
            if (!codeObject) return { ...state, error: "File was not found" };
            
            const updatedCodes = { ...state.codes };
            updatedCodes[codeUuid] = { ...codeObject, code, initialCode: code };
            
            return { ...state, codes: updatedCodes };
        }
        
        case "delete": {
            const nodeId = action.payload;
            if (!(nodeId in state.nodes)) return state;
            
            const updatedNodes = { ...state.nodes };
            delete updatedNodes[nodeId];
            
            return { ...state, nodes: updatedNodes };
        }
        
        case "openNode": {
            const nodeId = action.payload;
            const node = nodeId 
                ? state.nodes[nodeId]
                : state.nodes[Object.keys(state.nodes)[0] ?? ""];

            if (!node) return { ...state, error: "No nodes found" };

            state.openNodes.add(node.nodeId);

            const openCodes = Array.from(state.openCodes).filter(codeUuid => state.codes[codeUuid]!.persistent);
            state.openCodes.clear();
            openCodes.forEach(codeUuid => state.openCodes.add(codeUuid));
            getAllCodes(node).forEach(codeUuid => state.openCodes.add(codeUuid));

            return { ...state, currentNode: node };
        }
        
        case "openCode": {
            const codeUuid = action.payload;
            const codeObject = state.codes[codeUuid];
            if (!codeObject) return state;

            const parentNode = state.nodes[codeObject.fromNode];
            state.openCodes.add(codeUuid);

            return { 
                ...state, 
                currentCode: codeObject, 
                currentNode: parentNode 
            };
        }
        
        case "collapse":
            return { ...state, modalOpen: action.payload };
        
        case "setCamera":
            return { 
                ...state, 
                cameraX: action.payload.x, 
                cameraY: action.payload.y, 
                cameraZoom: action.payload.zoom 
            };
        
        case "setNodeView":
            return { ...state, nodeView: action.payload };
        
        case "updateTriggerCondition": {
            console.log(action.payload);
            const { nodeId, conditionPath, uuid, state: newState } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Deep clone the node to avoid mutating state directly
            const updatedNode = { ...node };
            const updatedTrigger = { ...updatedNode.node } as WorkspaceTrigger;
            
            // Navigate to the specific condition using the path
            let currentCondition = updatedTrigger.condition;
            for (let i = 0; i < conditionPath.length - 1; i++) {
                const pathPart = conditionPath[i];
                if (pathPart === "and" && currentCondition.and) {
                    currentCondition = currentCondition.and;
                } else if (pathPart === "or" && currentCondition.or) {
                    currentCondition = currentCondition.or;
                } else {
                    return state; // Invalid path
                }
            }
            
            // Update the condition
            const lastPathPart = conditionPath[conditionPath.length - 1];
            if (lastPathPart === "and" && currentCondition.and) {
                currentCondition.and.uuid = uuid;
                currentCondition.and.state = newState;
            } else if (lastPathPart === "or" && currentCondition.or) {
                currentCondition.or.uuid = uuid;
                currentCondition.or.state = newState;
            } else {
                // Root condition
                currentCondition.uuid = uuid;
                currentCondition.state = newState;
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            return { ...state, nodes: updatedNodes };
        }
        
        default:
            return state;
    }
}

// Custom hook that provides class-like API
function useEditorState(
    parsedNodes: { [key: string]: WorkspaceNode },
    parsedCodes: { [key: string]: WorkspaceCode },
    gameId: number
) {
    const [state, dispatch] = useReducer(editorReducer, {
        gameId,
        nodes: parsedNodes,
        codes: parsedCodes,
        openCodes: new Set<string>(),
        openNodes: new Set<string>(),
        currentCode: undefined,
        currentNode: undefined,
        saving: false,
        opening: false,
        cameraX: 0,
        cameraY: 0,
        cameraZoom: 1,
        nodeView: "list" as const,
        error: undefined,
        success: undefined,
        modalOpen: false,
    });

    // Class-like API methods
    const editor = {
        // State getters
        getState: useCallback(() => state, [state]),
        getCurrentNode: useCallback(() => state.currentNode, [state.currentNode]),
        getCurrentCode: useCallback(() => state.currentCode, [state.currentCode]),
        
        // Simple actions
        clear: useCallback(() => dispatch({ type: "clear" }), [dispatch]),
        error: useCallback((message?: string) => dispatch({ type: "error", payload: message }), [dispatch]),
        success: useCallback((message?: string) => dispatch({ type: "success", payload: message }), [dispatch]),
        save: useCallback(() => dispatch({ type: "save" }), [dispatch]),
        saved: useCallback(() => dispatch({ type: "saved" }), [dispatch]),
        collapse: useCallback((value: boolean) => dispatch({ type: "collapse", payload: value }), [dispatch]),
        
        // Node actions
        openNode: useCallback((nodeId?: string) => dispatch({ type: "openNode", payload: nodeId }), [dispatch]),
        delete: useCallback((nodeId: string) => dispatch({ type: "delete", payload: nodeId }), [dispatch]),
        
        // Code actions
        edit: useCallback((codeUuid: string, code: string) => 
            dispatch({ type: "edit", payload: { codeUuid, code } }), [dispatch]),
        
        openCode: useCallback((codeUuid: string) => {
            dispatch({ type: "openCode", payload: codeUuid });
            
            // Handle async loading if needed
            const codeObject = state.codes[codeUuid];
            if (codeObject && !codeObject.code) {
                fetch(codeObject.url)
                    .then(res => res.text())
                    .then(code => {
                        dispatch({ type: "loaded", payload: { codeUuid, code } });
                    })
                    .catch(() => {
                        dispatch({ type: "error", payload: "Failed to load file" });
                    });
            }
        }, [dispatch, state.codes]),
        
        // Load code asynchronously
        load: useCallback(async (codeUuid: string, callback?: () => void): Promise<void> => {
            const codeObject = state.codes[codeUuid];
            if (!codeObject) {
                dispatch({ type: "error", payload: "File was not found" });
                return;
            }
            
            if (codeObject.code) {
                callback?.();
                return;
            }
            
            try {
                const response = await fetch(codeObject.url);
                const code = await response.text();
                dispatch({ type: "loaded", payload: { codeUuid, code } });
                callback?.();
            } catch (error) {
                dispatch({ type: "error", payload: "Failed to load file" });
            }
        }, [dispatch, state.codes]),
        
        // Camera actions
        setCamera: useCallback((x: number, y: number, zoom: number) => 
            dispatch({ type: "setCamera", payload: { x, y, zoom } }), [dispatch]),
        
        // View actions
        setNodeView: useCallback((view: "list" | "graph" | "table") => 
            dispatch({ type: "setNodeView", payload: view }), [dispatch]),
        
        // Trigger actions
        updateTriggerCondition: useCallback((nodeId: string, conditionPath: string[], uuid: string, state: string) => 
            dispatch({ type: "updateTriggerCondition", payload: { nodeId, conditionPath, uuid, state } }), [dispatch])
    };

    return {
        state,
        editor
    };
}

function getAllCodes(node: WorkspaceNode) {
    if(node.nodeType == "function") {
        return [(node.node as WorkspaceFunction).code];
    } else if(node.nodeType == "trigger") {
        return [(node.node as WorkspaceTrigger).code];
    } else if(node.nodeType == "interactive") {
        return Object.values((node.node as WorkspaceInteractive).methods);
    }

    return [];
}

function nodeTypeToColor(nodeType: WorkspaceNode["nodeType"]) {
    if(nodeType == "function") return "green-500";
    if(nodeType == "trigger") return "blue-500";
    if(nodeType == "interactive") return "red-500";
    return "gray-500";
}

export function MainEditor({ workspace, codes }: { workspace: Workspace, codes: { [key: string]: string } }) {
    if(!workspace.nodes) return null;
    const { toast } = useToast();

    const parsedNodes = workspace.nodes.reduce((acc, node) => {
        acc[node.nodeId] = node;
        return acc;
    }, {} as { [key: string]: WorkspaceNode });

    const parsedCodes = Object.entries(codes).reduce((acc, [uuid, url]) => {
        acc[uuid] = {
            code: null,
            initialCode: null,
            url: url,
            fromNode: Object.keys(parsedNodes).find(nodeId => getAllCodes(parsedNodes[nodeId]!).includes(uuid)) ?? "",
            persistent: false
        };
        return acc;
    }, {} as { [key: string]: WorkspaceCode });

    const { state, editor } = useEditorState(parsedNodes, parsedCodes, workspace.gameId);

    useEffect(() => {
        if(!state.error) return;
        toast({
            title: "Uh oh!",
            description: state.error,
            variant: "destructive",
            onOpenChange: (open) => { if(!open) editor.clear() }
        });
    }, [state.error]);

    useEffect(() => {
        if(!state.success) return;
        toast({
            title: "Success!",
            description: state.success,
            className: "bg-green-300",
            onOpenChange: (open) => { if(!open) editor.clear() }
        });
    }, [state.success]);
    
    return (
        <main className="flex flex-row bg-m-white dark:bg-m-black dark:text-m-white h-[calc(100vh-48px)]">
            <ResizablePanelGroup direction="horizontal" className="w-full h-full bg-m-white/80 dark:bg-m-black/80">
                <ResizablePanel className="h-full flex flex-row" minSize={20} defaultSize={75}>
                    { state.nodeView == "list" && (<ListView state={state} editor={editor} />) }
                    { state.nodeView == "graph" && (<GraphView state={state} editor={editor} />) }
                    { state.nodeView == "table" && (<TableView state={state} editor={editor} />) }

                    <div className="ml-auto flex flex-row">
                        { state.currentNode && !state.modalOpen && <Modal node={state.currentNode} state={state} editor={editor} /> }
                        <div className="flex flex-col items-center gap-2 w-10 p-2 h-full border-l border-m-primary/50">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-m-white"
                                onClick={() => editor.collapse(!state.modalOpen)}
                            >
                                <ChevronRight className={`${state.modalOpen ? "rotate-180" : ""} duration-300`} />
                            </Button>
                            {Array.from(state.openNodes).map((nodeId) => (
                                <Button
                                    key={nodeId}
                                    size="icon"
                                    className={`text-m-white flex flex-col justify-center items-center gap-0 rounded-none relative border
                                        border-${nodeTypeToColor(state.nodes[nodeId]?.nodeType ?? "function")}
                                        bg-${state.currentNode?.nodeId == nodeId ? nodeTypeToColor(state.nodes[nodeId]?.nodeType ?? "function") : "transparent"}
                                        hover:bg-${nodeTypeToColor(state.nodes[nodeId]?.nodeType ?? "function")}
                                    `}
                                    onClick={() => editor.openNode(nodeId)}
                                >
                                    {state.nodes[nodeId]?.nodeName.split(" ").slice(0, 2).map((word, i) =>
                                        <span key={i} className="text-xs">{word.length > 6 ? word.slice(0, 5) + "-" : word}</span>
                                    )}
                                </Button>
                            ))}
                        </div>
                    </div> 
                </ResizablePanel>

                <ResizableHandle />

                <ResizablePanel className="h-full" minSize={20} defaultSize={75}>
                    <Tabs 
                        value={Array.from(state.openCodes).find(uuid => state.codes[uuid] === state.currentCode) ?? ""} 
                        onValueChange={(value) => editor.openCode(value)}
                        className="h-full flex flex-col"
                    >
                        <TabsList className="w-full justify-start bg-m-primary/20 border-b border-m-primary/50 rounded-none">
                            {Array.from(state.openCodes).map((codeUuid) => {
                                const node = state.nodes[state.codes[codeUuid]!.fromNode];
                                return (
                                    <TabsTrigger 
                                        key={codeUuid} 
                                        value={codeUuid}
                                        className="flex items-center gap-2 bg-m-primary/20 border-b border-m-primary/50 rounded-none hover:bg-m-primary/30"
                                    >
                                        <span>{node?.nodeName || 'Untitled'}</span>
                                    </TabsTrigger>
                                );
                            })}
                        </TabsList>
                        {Array.from(state.openCodes).map((codeUuid) => (
                            <TabsContent 
                                key={codeUuid} 
                                value={codeUuid} 
                                className="flex-1 mt-0"
                            >
                                <CodeEditor state={state} editor={editor} />
                            </TabsContent>
                        ))}
                        {Array.from(state.openCodes).length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full w-full">
                                <h1 className="text-2xl font-bold">No code selected</h1>
                                <p className="text-sm text-gray-500">Select a code to edit</p>
                            </div>
                        )}
                    </Tabs>
                </ResizablePanel>
            </ResizablePanelGroup>
        </main>
    );
}