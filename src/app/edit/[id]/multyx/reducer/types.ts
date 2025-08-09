import type { WorkspaceNode } from "~/server/db/schema";
import type { WorkspacePlugin } from "~/lib/types";
import type { ChangeTracker } from "./changes";

export type WorkspaceCode = {
    code: string | null;
    initialCode: string | null;
    url: string;
    uuid: string;
    fromNode: string;
    language: "ts" | "js" | "html" | "css";
    persistent: boolean;
    codeName: string;
    references: string[]; // Array of node UUIDs that are referenced in this code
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
    layoutMode: "hierarchical" | "circular" | "grouped" | "random"; // layout mode for graph view

    error?: string;
    success?: string;

    // Change tracking
    changeTracker: ChangeTracker;
    
    // New save tracking
    nodeHashes: Map<string, string>; // nodeId to hash
    codeUpdates: Set<string>; // code UUIDs that need to be updated
    nodeDeletions: Set<string>; // node IDs that have been deleted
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
    saved: () => void;
    collapse: (value: boolean) => void;
    
    // Node actions
    openNode: (nodeId?: string) => void;
    delete: (nodeId: string) => void;
    closeNode: (nodeId: string) => void;
    createNode: (nodeType: "trigger" | "interactive" | "function" | "space", nodeName: string) => void;
    updateNodeName: (nodeId: string, nodeName: string) => void;
    

    // Code actions
    edit: (codeUuid: string, code: string) => void;
    openCode: (codeUuid: string) => void;
    load: (codeUuid: string, callback?: () => void) => Promise<void>;
    persist: (codeUuid: string) => void;
    
    // Camera actions
    setCamera: (x: number, y: number, zoom: number) => void;
    
    // View actions
    setNodeView: (view: "list" | "graph" | "table") => void;
    setLayoutMode: (mode: "hierarchical" | "circular" | "grouped" | "random") => void;
    
    // Trigger actions
    updateTriggerCondition: (nodeId: string, conditionPath: string[], uuid: string, state: string, positive?: boolean) => void;
    toggleTriggerConditionOperator: (nodeId: string, conditionPath: string[]) => void;
    removeTriggerCondition: (nodeId: string, conditionPath: string[]) => void;
    addTriggerCondition: (nodeId: string, conditionPath: string[]) => void;
    
    // Function actions
    updateFunctionParameters: (nodeId: string, parameters: { name: string; typeString: string }[]) => void;
    
    // Interactive actions
    updatePluginSettings: (nodeId: string, plugin: WorkspacePlugin | undefined) => void;
    addInteractiveEvent: (nodeId: string, eventName: string) => void;
    removeInteractiveEvent: (nodeId: string, eventName: string) => void;
    
    // Reference actions
    addCodeReference: (codeUuid: string, nodeId: string) => void;
    removeCodeReference: (codeUuid: string, nodeId: string) => void;
    
    // Change tracking methods
    getChanges: () => any[];
    hasUnsavedChanges: () => boolean;
    clearChanges: () => void;
    markSaved: () => void;
    saveChanges: () => Promise<void>;
};

// Internal dispatch action types
export type EditorAction = 
    | { type: "clear" }
    | { type: "error"; payload?: string }
    | { type: "success"; payload?: string }
    | { type: "saved" }
    | { type: "edit"; payload: { codeUuid: string; code: string } }
    | { type: "loaded"; payload: { codeUuid: string; code: string } }
    | { type: "delete"; payload: string }
    | { type: "createNode"; payload: { nodeType: "trigger" | "interactive" | "function" | "space"; nodeName: string } }
    | { type: "openNode"; payload?: string }
    | { type: "closeNode"; payload: string }
    | { type: "openCode"; payload: string }
    | { type: "collapse"; payload: boolean }
    | { type: "setCamera"; payload: { x: number; y: number; zoom: number } }
    | { type: "setNodeView"; payload: "list" | "graph" | "table" }
    | { type: "setLayoutMode"; payload: "hierarchical" | "circular" | "grouped" | "random" }
    | { type: "updateTriggerCondition"; payload: { nodeId: string; conditionPath: string[]; uuid: string; state: string; positive?: boolean } }
    | { type: "toggleTriggerConditionOperator"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "removeTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "addTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "persist"; payload: string }
    | { type: "updateFunctionParameters"; payload: { nodeId: string; parameters: { name: string; typeString: string }[] } }
    | { type: "updatePluginSettings"; payload: { nodeId: string; plugin: WorkspacePlugin | undefined } }
    | { type: "addInteractiveEvent"; payload: { nodeId: string; eventName: string } }
    | { type: "removeInteractiveEvent"; payload: { nodeId: string; eventName: string } }
    | { type: "addCodeReference"; payload: { codeUuid: string; nodeId: string } }
    | { type: "removeCodeReference"; payload: { codeUuid: string; nodeId: string } }
    | { type: "trackNodeChange"; payload: { nodeId: string; changes: any; nodeType: any; clientGeneratedId?: string } }
    | { type: "trackCodeChange"; payload: { codeUuid: string; changes: any; clientGeneratedId?: string } }
    | { type: "clearChanges" }
    | { type: "markSaved" }
    | { type: "updateNodeId"; payload: { oldId: string; newId: string } }
    | { type: "updateCodeId"; payload: { oldId: string; newId: string } }
    | { type: "initializeNodeHashes" }
    | { type: "addCodeUpdate"; payload: string }
    | { type: "clearCodeUpdates" }
    | { type: "updateNodeName"; payload: { nodeId: string; nodeName: string } };