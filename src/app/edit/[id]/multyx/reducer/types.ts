import type { ChangeTracker } from "./changes";
import type { WorkspaceFunction, WorkspaceTeam, WorkspaceState, WorkspaceDisplay, WorkspaceTrigger, WorkspaceClient, WorkspaceSignal, WorkspaceRace, WorkspaceSwitch, WorkspaceCall, WorkspaceReceiver } from "~/lib/types";

export type NodeType = "trigger" | "team" | "state" | "function" | "display" | "client" | "signal" | "race" | "switch" | "call" | "receiver";
export type WorkspaceNode<T extends NodeType = NodeType> = {
    nodeId: string;
    nodeType: T;
    nodeName: string;
    workspaceId: number;
    node: T extends "trigger" ? WorkspaceTrigger : T extends "team" ? WorkspaceTeam : T extends "state" ? WorkspaceState : T extends "function" ? WorkspaceFunction : T extends "display" ? WorkspaceDisplay : T extends "signal" ? WorkspaceSignal : T extends "race" ? WorkspaceRace : T extends "switch" ? WorkspaceSwitch : T extends "call" ? WorkspaceCall : T extends "receiver" ? WorkspaceReceiver : WorkspaceClient;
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

    modalOpen: boolean; // true if the modal overlay is open

    saving: boolean; // true if going through saving logic / requests
    opening: boolean; // true if opening a file and sending requests

    cameraX: number; // x position of camera
    cameraY: number; // y position of camera
    cameraZoom: number; // zoom level of camera

    nodeView: "list" | "graph" | "table"; // view of nodes

    // Tab state
    activeTab: string; // ID of the currently active tab ("basis", "workflow")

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
    // Simple actions
    clear: () => void;
    error: (message?: string) => void;
    success: (message?: string) => void;
    saved: () => void;
    toggleModal: (value?: boolean) => void;
    
    // Node actions
    openNode: (nodeId?: string) => void;
    delete: (nodeId: string) => void;
    closeNode: (nodeId: string) => void;
    createNode: (nodeType: "trigger" | "team" | "state" | "function" | "display" | "signal" | "race" | "switch" | "call" | "receiver", nodeName: string) => void;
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
    
    // Tab actions
    setActiveTab: (tabId: string) => void;
    
    // Trigger actions
    updateTriggerCondition: (nodeId: string, conditionPath: string[], uuid: string, state: string, positive?: boolean) => void;
    toggleTriggerConditionOperator: (nodeId: string, conditionPath: string[]) => void;
    removeTriggerCondition: (nodeId: string, conditionPath: string[]) => void;
    addTriggerCondition: (nodeId: string, conditionPath: string[]) => void;
    updateTriggerTriggerOn: (nodeId: string, triggerOn: "change" | "frame") => void;
    updateTriggerThen: (nodeId: string, then: string | undefined) => void;
    
    // Function actions
    updateFunctionParameters: (nodeId: string, parameters: { name: string; typeString: string }[]) => void;
    
    // Signal actions
    updateSignalTypeString: (nodeId: string, typeString: string) => void;
    
    // Team actions
    updateSchema: (nodeId: string, schema: string | undefined) => void;

    // Client actions
    updateClientController: (nodeId: string, controller: string[]) => void;
    updateClientSchema: (nodeId: string, schema: string | undefined) => void;
    
    // Workflow node actions
    updateNodeThen: (nodeId: string, then: string | undefined) => void;
    updateRaceFunction: (raceNodeId: string, functionIndex: number, actionUuid: string | undefined) => void;
    updateSwitchCase: (switchNodeId: string, caseIndex: number, caseActionUuid: string | undefined) => void;
    updateSwitchDefault: (switchNodeId: string, defaultActionUuid: string | undefined) => void;
    
    // Context block actions
    updateTriggerContext: (nodeId: string, context: { name: string; type: string } | undefined) => void;
    updateReceiverContext: (nodeId: string, context: { name: string; type: string }) => void;
    updateCallContext: (nodeId: string, context: { name: string; type: string }) => void;
    updateRaceContext: (nodeId: string, context: { name: string; type: string }) => void;
    
    // Workflow management actions
    addNodeToWorkflow: (initiatorId: string, nodeId: string) => void;
    removeNodeFromWorkflow: (initiatorId: string, nodeId: string) => void;
    updateNodeConnection: (sourceNodeId: string, targetNodeId: string | undefined) => void;
    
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
    | { type: "createNode"; payload: { nodeType: "trigger" | "team" | "state" | "function" | "display" | "signal" | "race" | "switch" | "call" | "receiver"; nodeName: string } }
    | { type: "openNode"; payload?: string }
    | { type: "closeNode"; payload: string }
    | { type: "openCode"; payload: string }
    | { type: "toggleModal"; payload?: boolean }
    | { type: "setCamera"; payload: { x: number; y: number; zoom: number } }
    | { type: "setNodeView"; payload: "list" | "graph" | "table" }
    | { type: "setActiveTab"; payload: string }
    | { type: "updateTriggerCondition"; payload: { nodeId: string; conditionPath: string[]; uuid: string; state: string; positive?: boolean } }
    | { type: "toggleTriggerConditionOperator"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "removeTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "addTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "updateTriggerTriggerOn"; payload: { nodeId: string; triggerOn: "change" | "frame" } }
    | { type: "updateTriggerThen"; payload: { nodeId: string; then: string | undefined } }
    | { type: "persist"; payload: string }
    | { type: "updateFunctionParameters"; payload: { nodeId: string; parameters: { name: string; typeString: string }[] } }
    | { type: "updateSignalTypeString"; payload: { nodeId: string; typeString: string } }
    | { type: "updateSchema"; payload: { nodeId: string; schema: string | undefined } }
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
    | { type: "updateClientSchema"; payload: { nodeId: string; schema: string | undefined } }
    | { type: "updateNodeThen"; payload: { nodeId: string; then: string | undefined } }
    | { type: "updateRaceFunction"; payload: { raceNodeId: string; functionIndex: number; actionUuid: string | undefined } }
    | { type: "updateSwitchCase"; payload: { switchNodeId: string; caseIndex: number; caseActionUuid: string | undefined } }
    | { type: "updateSwitchDefault"; payload: { switchNodeIdDefault: string; defaultActionUuid: string | undefined } }
    | { type: "updateTriggerContext"; payload: { nodeId: string; context: { name: string; type: string } | undefined } }
    | { type: "updateReceiverContext"; payload: { nodeId: string; context: { name: string; type: string } } }
    | { type: "updateCallContext"; payload: { nodeId: string; context: { name: string; type: string } } }
    | { type: "updateRaceContext"; payload: { nodeId: string; context: { name: string; type: string } } }
    | { type: "addNodeToWorkflow"; payload: { initiatorId: string; nodeId: string } }
    | { type: "removeNodeFromWorkflow"; payload: { initiatorId: string; nodeId: string } }
    | { type: "updateNodeConnection"; payload: { sourceNodeId: string; targetNodeId: string | undefined } };