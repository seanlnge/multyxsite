import type { ChangeTracker } from "./changes";
import type { WorkspaceFunction, WorkspaceInteractive, WorkspaceSpace, WorkspaceTrigger, WorkspaceClient, WorkspaceSignal } from "~/lib/types";

export type WorkspaceNode<T extends "trigger" | "interactive" | "function" | "space" | "client" | "signal" = "trigger" | "interactive" | "function" | "space" | "client" | "signal"> = {
    nodeId: string;
    nodeType: T;
    nodeName: string;
    workspaceId: number;
    node: T extends "trigger" ? WorkspaceTrigger : T extends "interactive" ? WorkspaceInteractive : T extends "function" ? WorkspaceFunction : T extends "space" ? WorkspaceSpace : T extends "signal" ? WorkspaceSignal : WorkspaceClient;
}

export type WorkspaceTriggerCondition = {
    positive: boolean;
    uuid: string;
    state: string;
    and: WorkspaceTriggerCondition | null;
    or: WorkspaceTriggerCondition | null;
}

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
    async: boolean;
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
    createNode: (nodeType: "trigger" | "interactive" | "function" | "space" | "signal", nodeName: string) => void;
    updateNodeName: (nodeId: string, nodeName: string) => void;
    updateNode: (nodeId: string, node: WorkspaceNode) => void;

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
    updateTriggerTriggerOn: (nodeId: string, triggerOn: "change" | "frame") => void;
    
    // Function actions
    updateFunctionParameters: (nodeId: string, parameters: { name: string; typeString: string }[]) => void;
    
    // Signal actions
    updateSignalTypeString: (nodeId: string, typeString: string) => void;
    
    // Interactive actions
    updateSchema: (nodeId: string, schema: string | undefined) => void;
    addInteractiveState: (nodeId: string, stateName: string) => void;
    deleteInteractiveState: (nodeId: string, stateName: string) => void;
    renameInteractiveState: (nodeId: string, oldStateName: string, newStateName: string) => void;

    // Client actions
    updateClientController: (nodeId: string, controller: string[]) => void;
    updateClientSchema: (nodeId: string, schema: string | undefined) => void;
    
    // Reference actions
    addCodeReference: (codeUuid: string, nodeId: string) => void;
    removeCodeReference: (codeUuid: string, nodeId: string) => void;
    
    // Code async actions
    updateCodeAsync: (codeUuid: string, async: boolean) => void;
    
    // Change tracking methods
    getChanges: () => ChangeTracker[];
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
    | { type: "createNode"; payload: { nodeType: "trigger" | "interactive" | "function" | "space" | "signal"; nodeName: string } }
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
    | { type: "updateTriggerTriggerOn"; payload: { nodeId: string; triggerOn: "change" | "frame" } }
    | { type: "persist"; payload: string }
    | { type: "updateFunctionParameters"; payload: { nodeId: string; parameters: { name: string; typeString: string }[] } }
    | { type: "updateSignalTypeString"; payload: { nodeId: string; typeString: string } }
    | { type: "updateSchema"; payload: { nodeId: string; schema: string | undefined } }
    | { type: "addInteractiveState"; payload: { nodeId: string; stateName: string } }
    | { type: "deleteInteractiveState"; payload: { nodeId: string; stateName: string } }
    | { type: "renameInteractiveState"; payload: { nodeId: string; oldStateName: string; newStateName: string } }
    | { type: "addCodeReference"; payload: { codeUuid: string; nodeId: string } }
    | { type: "removeCodeReference"; payload: { codeUuid: string; nodeId: string } }
    | { type: "updateCodeAsync"; payload: { codeUuid: string; async: boolean } }
    | { type: "clearChanges" }
    | { type: "markSaved" }
    | { type: "updateNodeId"; payload: { oldId: string; newId: string } }
    | { type: "updateCodeId"; payload: { oldId: string; newId: string } }
    | { type: "initializeNodeHashes" }
    | { type: "addCodeUpdate"; payload: string }
    | { type: "clearCodeUpdates" }
    | { type: "updateNodeName"; payload: { nodeId: string; nodeName: string } }
    | { type: "updateNode"; payload: { nodeId: string; node: WorkspaceNode } }
    | { type: "updateClientController"; payload: { nodeId: string; controller: string[] } }
    | { type: "updateClientSchema"; payload: { nodeId: string; schema: string | undefined } };