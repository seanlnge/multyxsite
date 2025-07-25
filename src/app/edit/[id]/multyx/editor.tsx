"use client";

import { type Workspace, type WorkspaceNode } from "~/server/db/schema";
import { useEffect, useReducer, useCallback, useState } from "react";
import { useToast } from "~/app/components/hooks/use-toast";
import ListView from "./views/listview";
import GraphView from "./views/graphview";
import TableView from "./views/tableview";
import { ResizablePanel, ResizablePanelGroup, ResizableHandle } from "~/app/components/ui/resizable";
import CodeEditor from "./code";
import Modal from "./modals/modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/app/components/ui/tabs";
import { type WorkspaceFunction, type WorkspaceInteractive } from "~/lib/templates";
import { type WorkspaceTrigger } from "~/lib/templates";
import { Button } from "~/app/components/ui/button";
import { ChevronDown, ChevronRight, Check, Plus, X, List, Table, Network } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "~/app/components/ui/popover";
import { ScrollArea, ScrollBar } from "~/app/components/ui/scroll-area";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "~/app/components/ui/hover-card";
import useWindowDimensions from "~/app/components/hooks/use-window";

type WorkspaceCode = {
    code: string | null;
    initialCode: string | null;
    url: string;
    uuid: string;
    fromNode: string;
    persistent: boolean;
    codeName: string;
}

export type EditorState = {
    gameId: number;

    nodes: Record<string, WorkspaceNode>;
    codes: Record<string, WorkspaceCode>; // uuid to code

    openCodes: Set<string>; // uuids of codes that are open
    currentCode: WorkspaceCode | undefined; // the active code
    openNodes: Set<string>; // uuids of nodes that are open
    currentNode: WorkspaceNode | undefined; // the active node

    modalClosed: boolean;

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
    persist: (codeUuid: string) => void;
    
    // Camera actions
    setCamera: (x: number, y: number, zoom: number) => void;
    
    // View actions
    setNodeView: (view: "list" | "graph" | "table") => void;
    
    // Trigger actions
    updateTriggerCondition: (nodeId: string, conditionPath: string[], uuid: string, state: string, positive?: boolean) => void;
    toggleTriggerConditionOperator: (nodeId: string, conditionPath: string[]) => void;
    removeTriggerCondition: (nodeId: string, conditionPath: string[]) => void;
    addTriggerCondition: (nodeId: string, conditionPath: string[]) => void;
    
    // Function actions
    updateFunctionParameters: (nodeId: string, parameters: { name: string; typeString: string }[]) => void;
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
    | { type: "updateTriggerCondition"; payload: { nodeId: string; conditionPath: string[]; uuid: string; state: string; positive?: boolean } }
    | { type: "toggleTriggerConditionOperator"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "removeTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "addTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "persist"; payload: string }
    | { type: "updateFunctionParameters"; payload: { nodeId: string; parameters: { name: string; typeString: string }[] } };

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
            getAllCodes(node).forEach(({ codeUuid }) => state.openCodes.add(codeUuid));

            return { ...state, currentNode: node };
        }
        
        case "openCode": {
            const codeUuid = action.payload;
            const codeObject = state.codes[codeUuid];
            if (!codeObject) return state;

            state.openCodes.add(codeUuid);

            return { 
                ...state, 
                currentCode: codeObject,
            };
        }
        
        case "collapse":
            return { ...state, modalClosed: action.payload };
        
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
            const { nodeId, conditionPath, uuid, state: newState, positive } = action.payload;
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
                if (positive !== undefined) {
                    currentCondition.and.positive = positive;
                }
            } else if (lastPathPart === "or" && currentCondition.or) {
                currentCondition.or.uuid = uuid;
                currentCondition.or.state = newState;
                if (positive !== undefined) {
                    currentCondition.or.positive = positive;
                }
            } else {
                // Root condition
                currentCondition.uuid = uuid;
                currentCondition.state = newState;
                if (positive !== undefined) {
                    currentCondition.positive = positive;
                }
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            return { ...state, nodes: updatedNodes };
        }
        
        case "toggleTriggerConditionOperator": {
            const { nodeId, conditionPath } = action.payload;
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
            
            // Toggle between and/or
            const lastPathPart = conditionPath[conditionPath.length - 1];
            if (lastPathPart === "and" && currentCondition.and) {
                // Convert and to or
                const andCondition = currentCondition.and;
                currentCondition.or = andCondition;
                currentCondition.and = null;
            } else if (lastPathPart === "or" && currentCondition.or) {
                // Convert or to and
                const orCondition = currentCondition.or;
                currentCondition.and = orCondition;
                currentCondition.or = null;
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            return { ...state, nodes: updatedNodes };
        }
        
        case "removeTriggerCondition": {
            const { nodeId, conditionPath } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Deep clone the node to avoid mutating state directly
            const updatedNode = { ...node };
            const updatedTrigger = { ...updatedNode.node } as WorkspaceTrigger;
            
            // If it's the root condition, we can't remove it - just reset it
            if (conditionPath.length === 0) {
                updatedTrigger.condition = {
                    uuid: "client",
                    state: "join",
                    positive: true,
                    and: null,
                    or: null
                };
            } else {
                // Navigate to the parent condition using the path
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
                
                // Remove the condition by setting it to null
                const lastPathPart = conditionPath[conditionPath.length - 1];
                if (lastPathPart === "and") {
                    currentCondition.and = null;
                } else if (lastPathPart === "or") {
                    currentCondition.or = null;
                }
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            return { ...state, nodes: updatedNodes };
        }
        
        case "addTriggerCondition": {
            const { nodeId, conditionPath } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Deep clone the node to avoid mutating state directly
            const updatedNode = { ...node };
            const updatedTrigger = { ...updatedNode.node } as WorkspaceTrigger;
            
            // Navigate to the specific condition using the path
            let currentCondition = updatedTrigger.condition;
            for (let i = 0; i < conditionPath.length; i++) {
                const pathPart = conditionPath[i];
                if (pathPart === "and" && currentCondition.and) {
                    currentCondition = currentCondition.and;
                } else if (pathPart === "or" && currentCondition.or) {
                    currentCondition = currentCondition.or;
                } else {
                    return state; // Invalid path
                }
            }
            
            // Add a new "and" condition with random node and state
            const availableNodes = Object.keys(state.nodes).filter(uuid => 
                state.nodes[uuid]?.nodeType === "interactive" || uuid === "client" || uuid === "multyx"
            );
            const randomNode = availableNodes[Math.floor(Math.random() * availableNodes.length)] || "client";
            
            const getAvailableStates = (uuid: string) => {
                if(uuid === "client" || uuid === "multyx") {
                    return ["join", "leave", "update"];
                }
                const node = state.nodes[uuid];
                if(node?.nodeType === "interactive") {
                    return (node.node as any).states || ["join"];
                }
                return ["join"];
            };
            
            const availableStates = getAvailableStates(randomNode);
            const randomState = availableStates[Math.floor(Math.random() * availableStates.length)] || "join";
            
            // Create a new condition with random node and state
            const newCondition = {
                uuid: randomNode,
                state: randomState,
                positive: true,
                and: null,
                or: null
            };
            
            // Simply add the new condition as an "and" condition
            if(currentCondition.and) {
                currentCondition.and.and = newCondition;
            } else if(currentCondition.or) {
                currentCondition.or.and = newCondition;
            } else {
                currentCondition.and = newCondition;
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            return { ...state, nodes: updatedNodes };
        }
        
        case "persist": {
            const codeUuid = action.payload;
            if (!state.codes[codeUuid]) return state;

            state.codes[codeUuid].persistent = !state.codes[codeUuid].persistent;
            return { ...state };
        }
        
        case "updateFunctionParameters": {
            const { nodeId, parameters } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "function") return state;
            // Deep clone node
            const updatedNode = { ...node, node: { ...node.node, parameters } };
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            return { ...state, nodes: updatedNodes };
        }
        
        default:
            return state;
    }
}

// Custom hook that provides class-like API
function useEditorState(
    parsedNodes: Record<string, WorkspaceNode>,
    parsedCodes: Record<string, WorkspaceCode>,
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
        modalClosed: false,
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
            editor.load(codeUuid, () => {
                dispatch({ type: "openCode", payload: codeUuid });
            });
        }, [dispatch]),
        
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
        updateTriggerCondition: useCallback((nodeId: string, conditionPath: string[], uuid: string, state: string, positive?: boolean) => 
            dispatch({ type: "updateTriggerCondition", payload: { nodeId, conditionPath, uuid, state, positive } }), [dispatch]),
        toggleTriggerConditionOperator: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "toggleTriggerConditionOperator", payload: { nodeId, conditionPath } }), [dispatch]),
        removeTriggerCondition: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "removeTriggerCondition", payload: { nodeId, conditionPath } }), [dispatch]),
        addTriggerCondition: useCallback((nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "addTriggerCondition", payload: { nodeId, conditionPath } }), [dispatch]),
        
        // Persist actions
        persist: useCallback((codeUuid: string) => dispatch({ type: "persist", payload: codeUuid }), [dispatch]),

        // Function actions
        updateFunctionParameters: useCallback((nodeId: string, parameters: { name: string; typeString: string }[]) => {
            dispatch({ type: "updateFunctionParameters", payload: { nodeId, parameters } });
        }, []),
    };

    return {
        state,
        editor
    };
}

function getAllCodes(node: WorkspaceNode) {
    if(node.nodeType == "function") {
        return [{ codeUuid: (node.node as WorkspaceFunction).code, codeName: "function" }];
    } else if(node.nodeType == "trigger") {
        return [{ codeUuid: (node.node as WorkspaceTrigger).code, codeName: "trigger" }];
    } else if(node.nodeType == "interactive") {
        return Object.entries((node.node as WorkspaceInteractive).methods).map(([key, value]) => ({ codeUuid: value, codeName: key }));
    }

    return [];
}

export function MainEditor({ workspace, codes }: { workspace: Workspace, codes: Record<string, string> }) {
    if(!workspace.nodes) return null;
    const { toast } = useToast();

    const parsedNodes = workspace.nodes.reduce((acc, node) => {
        acc[node.nodeId] = node;
        return acc;
    }, {} as Record<string, WorkspaceNode>);

    const parsedCodes = Object.entries(codes).reduce((acc, [uuid, url]) => {
        const fromNode = Object.keys(parsedNodes).find(nodeId => getAllCodes(parsedNodes[nodeId]!).some(x => x.codeUuid == uuid)) ?? "";
        const codeName = getAllCodes(parsedNodes[fromNode]!).find(x => x.codeUuid == uuid)?.codeName ?? "Untitled";
        
        acc[uuid] = {
            code: null,
            initialCode: null,
            url: url,
            uuid: uuid,
            fromNode: fromNode,
            persistent: false,
            codeName: codeName
        };
        return acc;
    }, {} as Record<string, WorkspaceCode>);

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

    // Update the active unpersisted code when the current node changes
    const [unpersistedOpen, setUnpersistedOpen] = useState(false);
    const [activeUnpersistedCode, setActiveUnpersistedCode] = useState<string | null>(null);

    useEffect(() => {
        if(!state.currentNode) return;
        const allCodes = getAllCodes(state.currentNode);
        setActiveUnpersistedCode(allCodes[0]?.codeUuid ?? null);
        editor.openCode(allCodes[0]?.codeUuid ?? "");
    }, [state.currentNode]);

    useEffect(() => {
        if(!state.currentCode) return;
        if(state.currentCode.persistent) return;
        setActiveUnpersistedCode(state.currentCode.uuid);
    }, [state.currentCode]);
    
    const { width } = useWindowDimensions();

    return (
        <main className="flex-1 flex flex-row bg-m-white dark:bg-m-black dark:text-m-white h-[calc(100vh-96px)]">
            <ResizablePanelGroup direction="horizontal" className="w-full h-full bg-m-white/80 dark:bg-m-black/80">
                <ResizablePanel className="h-full flex flex-row">
                    { state.nodeView == "list" && (<ListView state={state} editor={editor} />) }
                    { state.nodeView == "graph" && (<GraphView state={state} editor={editor} />) }
                    { state.nodeView == "table" && (<TableView state={state} editor={editor} />) }
                </ResizablePanel>

                <ResizableHandle />

                <ResizablePanel className="h-full flex flex-row" minSize={Math.round((state.modalClosed ? 48 : 432) / width * 100)} defaultSize={25}>
                    <div className="ml-auto flex flex-row">
                        <div className="flex flex-col items-center gap-2 w-12 p-2 h-full border-l border-m-primary/50">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30"
                                onClick={() => editor.collapse(!state.modalClosed)}
                            >
                                <ChevronRight className={`${state.modalClosed ? "rotate-180" : ""} duration-300`} />
                            </Button>

                            {Array.from(state.openNodes).map((nodeId) => {
                                const nodeType = state.nodes[nodeId]?.nodeType ?? "function";
                                const isCurrentNode = state.currentNode?.nodeId === nodeId;
                                
                                const getBorderClass = () => {
                                    switch (nodeType) {
                                        case "function": return "border-green-500";
                                        case "trigger": return "border-blue-500";
                                        case "interactive": return "border-teal-500";
                                        default: return "border-gray-500";
                                    }
                                };
                                
                                const getBgClass = () => {
                                    if (!isCurrentNode) return "bg-transparent";
                                    switch (nodeType) {
                                        case "function": return "bg-green-500";
                                        case "trigger": return "bg-blue-500";
                                        case "interactive": return "bg-teal-500";
                                        default: return "bg-gray-500";
                                    }
                                };
                                
                                const getHoverClass = () => {
                                    switch (nodeType) {
                                        case "function": return "hover:bg-green-500";
                                        case "trigger": return "hover:bg-blue-500";
                                        case "interactive": return "hover:bg-teal-500";
                                        default: return "hover:bg-gray-500";
                                    }
                                };
                                
                                return (
                                    <Button
                                        key={nodeId}
                                        size="icon"
                                        className={`text-m-black dark:text-m-white flex flex-col justify-center items-center gap-0 rounded-sm relative border ${getBorderClass()} ${getBgClass()} ${getHoverClass()}`}
                                        onClick={() => editor.openNode(nodeId)}
                                    >
                                        {state.nodes[nodeId]?.nodeName.split(" ").slice(0, 2).map((word, i) =>
                                            <span key={i} className="text-xs">{word.length > 6 ? word.slice(0, 5) + "-" : word}</span>
                                        )}
                                    </Button>
                                );
                            })}

                            <div className="mt-auto flex flex-col items-center gap-2 w-12 p-2 border-l border-m-primary/50">
                                <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => editor.setNodeView("list")}>
                                    <List className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => editor.setNodeView("table")}>
                                    <Table className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="text-m-black dark:text-m-white bg-m-grey/20 hover:bg-m-grey/30" onClick={() => editor.setNodeView("graph")}>
                                    <Network className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                        { state.currentNode && !state.modalClosed && <Modal node={state.currentNode} state={state} editor={editor} /> }
                    </div>
                    <Tabs 
                        value={Array.from(state.openCodes).find(uuid => state.codes[uuid] === state.currentCode) ?? ""} 
                        onValueChange={(value) => editor.openCode(value)}
                        className={`h-full flex flex-col bg-m-primary/50 ${state.modalClosed ? "w-full" : "w-[calc(100%-432px)]"}`}
                    >
                        <TabsList className="w-full justify-start rounded-none bg-transparent flex flex-row gap-2 h-auto">
                            <div className="p-1 flex flex-row gap-2 items-center border-r border-gray-500">
                                <TabsTrigger value={activeUnpersistedCode ?? ""} className="m-0 flex items-center h-6 w-32 gap-2 px-4 border border-m-primary rounded-sm bg-m-primary/35 data-[state=active]:bg-m-primary">
                                    <span className="text-white font-medium">{state.codes[activeUnpersistedCode ?? ""]?.codeName}</span>
                                </TabsTrigger>

                                <Popover open={unpersistedOpen} onOpenChange={setUnpersistedOpen}>
                                    <PopoverTrigger asChild>
                                        <span className="flex flex-row items-center justify-between gap-1 rounded-sm hover:bg-m-primary-white/20 p-1">
                                            <ChevronDown className="w-4 h-4" />
                                        </span>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-48 p-0" align="start">
                                        <ScrollArea className="max-h-64 h-min">
                                            <div className="p-1">
                                                {state.currentNode && getAllCodes(state.currentNode).map(({ codeUuid }) => (
                                                    <div
                                                        key={codeUuid}
                                                        className={`flex items-center justify-between p-2 rounded-sm cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 ${
                                                            codeUuid === activeUnpersistedCode ? "bg-blue-50 dark:bg-blue-900/20" : ""
                                                        }`}
                                                        onClick={() => {
                                                            setActiveUnpersistedCode(codeUuid);
                                                            editor.openCode(codeUuid);
                                                            setUnpersistedOpen(false);
                                                        }}
                                                    >
                                                        <span className="text-sm">{state.codes[codeUuid]?.codeName}</span>
                                                        {codeUuid === activeUnpersistedCode && <Check className="w-4 h-4 text-blue-600" />}
                                                    </div>
                                                ))}
                                            </div>
                                        </ScrollArea>
                                    </PopoverContent>
                                </Popover>

                                { (activeUnpersistedCode == state.currentCode?.uuid && !state.codes[activeUnpersistedCode ?? ""]?.persistent) && (
                                    <HoverCard>
                                        <HoverCardTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-6 text-m-white" onClick={() => editor.persist(activeUnpersistedCode ?? "")}>
                                                {state.codes[activeUnpersistedCode ?? ""]?.persistent ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                            </Button>
                                        </HoverCardTrigger>
                                        <HoverCardContent className="w-min px-1 py-0">
                                            <p className="text-nowrap text-sm">Keep code open after closing node</p>
                                        </HoverCardContent>
                                    </HoverCard>
                                )}
                            </div>

                            <ScrollArea className="ml-auto">
                                <div className="p-1 flex flex-row gap-1">
                                {Array.from(state.openCodes).filter(uuid => state.codes[uuid]!.persistent).map((codeUuid) => {
                                    const node = state.nodes[state.codes[codeUuid]!.fromNode];
                                    return (
                                        <TabsTrigger 
                                            key={codeUuid} 
                                            value={codeUuid}
                                            className="m-0 flex items-center justify-center h-6 w-44 px-4 border border-m-primary rounded-sm bg-m-primary/35 text-gray-500 data-[state=active]:text-m-white data-[state=active]:bg-m-primary"
                                        >
                                            <span className="text-sm font-header">
                                                {node?.nodeName ? node.nodeName.length > 10 ? node.nodeName.slice(0, 7) + "..." : node.nodeName : "Untitled"}
                                            </span>
                                            <ChevronRight className="size-3" />
                                            <span className="text-sm font-header text-m-accent">
                                                {state.codes[codeUuid] ? (state.codes[codeUuid]?.codeName.length > 12 ? state.codes[codeUuid]?.codeName.slice(0, 9) + "..." : state.codes[codeUuid]?.codeName) : "Untitled"}
                                            </span>
                                            <div className="w-4 h-4 ml-auto flex items-center justify-center text-m-white hover:text-m-primary hover:bg-m-primary-black/70 rounded-sm" onClick={() => editor.persist(codeUuid)}>
                                                <X className="w-3 h-3" />
                                            </div>
                                        </TabsTrigger>
                                        );
                                    })}
                                </div>
                                <ScrollBar orientation="horizontal" className="h-1 mt-1" />
                            </ScrollArea>
                        </TabsList>
                        <TabsContent 
                            value={state.currentCode?.uuid ?? ""}
                            className="flex-1 mt-0"
                        >
                            <CodeEditor state={state} editor={editor} />
                        </TabsContent>
                    </Tabs>
                </ResizablePanel>
            </ResizablePanelGroup>
        </main>
    );
}