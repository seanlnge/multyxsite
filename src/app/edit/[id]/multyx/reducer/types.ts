import type { ChangeTracker } from "./changes";
import type { WorkspaceFunction, WorkspaceTeam, WorkspaceState, WorkspaceDisplay, WorkspaceTrigger, WorkspaceClient, WorkspaceSignal, WorkspaceRace, WorkspaceSwitch, WorkspaceCall, WorkspaceReceiver, WorkspaceRaceCase, WorkspaceSwitchCase, WorkspaceRandom, WorkspaceLoop, WorkspaceIf, WorkspaceDirector, WorkspaceScript, WorkspaceAction } from "~/lib/types";

export type BasisNodeType = "team" | "state" | "function" | "display" | "client" | "signal";
export type WorkflowNodeType = "race" | "switch" | "call" | "receiver" | "trigger" | "raceCase" | "switchCase" | "random" | "loop" | "if" | "director" | "script" | "action";
export type NodeType = BasisNodeType | WorkflowNodeType;

export type WorkspaceTriggerCondition = {
    uuid: string;
    state: string;
    positive: boolean;
    and: WorkspaceTriggerCondition | null;
    or: WorkspaceTriggerCondition | null;
};

export type WorkspaceNode<T extends NodeType = NodeType> = T extends BasisNodeType ? BasisNode<T> : T extends WorkflowNodeType ? WorkflowNode<T> : never;

export type BasisNode<T extends BasisNodeType = BasisNodeType> = {
    nodeId: string;
    nodeType: T;
    nodeName: string;
    workspaceId: number;
    node: T extends "team" ? WorkspaceTeam
        : T extends "state" ? WorkspaceState
        : T extends "function" ? WorkspaceFunction
        : T extends "display" ? WorkspaceDisplay
        : T extends "client" ? WorkspaceClient
        : T extends "signal" ? WorkspaceSignal
        : never;
};

export type WorkflowNode<T extends WorkflowNodeType = WorkflowNodeType> = {
    nodeId: string;
    nodeType: T;
    nodeName: string;
    workspaceId: number;
    node: T extends "race" ? WorkspaceRace
        : T extends "switch" ? WorkspaceSwitch
        : T extends "call" ? WorkspaceCall
        : T extends "receiver" ? WorkspaceReceiver
        : T extends "trigger" ? WorkspaceTrigger
        : T extends "raceCase" ? WorkspaceRaceCase
        : T extends "switchCase" ? WorkspaceSwitchCase
        : T extends "random" ? WorkspaceRandom
        : T extends "loop" ? WorkspaceLoop
        : T extends "if" ? WorkspaceIf
        : T extends "director" ? WorkspaceDirector
        : T extends "script" ? WorkspaceScript
        : T extends "action" ? WorkspaceAction
        : never;
};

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

// Configuration types for node creation
export type WorkflowNodeConfig = {
    functionUuid?: string;
    expression?: string;
    displayId?: string;
    iterableExpression?: string;
    context?: { name: string; type: string } | null;
    initialRaceFunction?: string;
};

export type ActionNodeConfig = {
    context?: { name: string; type: string } | null;
};

export type WorkflowTab = {
    initiatorId: string; // trigger or receiver nodeId
    initiatorName: string;
    workflowNodeIds: string[]; // all workflow nodes in this workflow
    activeWorkflowNodes: Set<string>; // pinned/active workflow nodes
};

export type EditorState = {
    gameId: number;

    nodes: Record<string, WorkspaceNode>;
    codes: Record<string, WorkspaceCode>; // uuid to code (only for function nodes)

    currentNode: WorkspaceNode | undefined; // the active node

    workflows: Record<string, WorkflowTab>; // workflowId to WorkflowTab
    activeWorkflow: string | undefined; // the active workflow ID

    modalOpen: boolean; // true if the modal overlay is open

    saving: boolean; // true if going through saving logic / requests
    opening: boolean; // true if opening a file and sending requests

    cameraX: number; // x position of camera
    cameraY: number; // y position of camera
    cameraZoom: number; // zoom level of camera

    nodeView: "list" | "graph"; // view of nodes

    // Tab state
    activeTab: string; // ID of the currently active tab ("basis", "workflow")

    // Workflow tab pins
    pinnedWorkflowIds: string[]; // list of initiatorIds that are pinned

    error?: string;
    success?: string;

    // Change tracking
    changeTracker: ChangeTracker;
    
    // New save tracking
    nodeHashes: Map<string, string>; // nodeId to hash
    codeUpdates: Set<string>; // code UUIDs that need to be updated
    nodeDeletions: Set<string>; // node IDs that have been deleted
};

export type RecursivePartial<T> = {
    [P in keyof T]?: T[P] extends object ? RecursivePartial<T[P]> : T[P];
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
    createBasisNode: (nodeType: BasisNodeType, nodeName: string) => void;
    createWorkflowNode: (nodeType: WorkflowNodeType, then: string | undefined, initiatorId: string, from?: string, insertBetween?: { sourceId: string, targetId: string }, config?: WorkflowNodeConfig) => void;
    createWorkflowInitiator: (nodeType: "trigger" | "receiver", nodeName: string) => void;
    createActionNode: (basisType: "team" | "display" | "function" | "signal", basisNode: string, actionType: string, initiatorId: string, config?: ActionNodeConfig) => void;
    updateNode<T extends NodeType>(nodeId: string, node: RecursivePartial<WorkspaceNode<T>>): void;
    updateCode: (codeUuid: string, code: RecursivePartial<WorkspaceCode>) => void;

    // Code actions (only for function nodes)
    load: (codeUuid: string, callback?: () => void) => Promise<void>;
    
    // Workflow actions
    setActiveWorkflow: (workflowId: string) => void;
    toggleWorkflowNodeActive: (workflowId: string, nodeId: string) => void;
    updateNodeName: (nodeId: string, nodeName: string) => void;
    
    // Camera actions
    setCamera: (x: number, y: number, zoom: number) => void;
    
    // View actions
    setNodeView: (view: "list" | "graph") => void;
    
    // Tab actions
    setActiveTab: (tabId: string) => void;
    pinWorkflow: (initiatorId: string) => void;
    unpinWorkflow: (initiatorId: string) => void;
    togglePinWorkflow: (initiatorId: string) => void;
    deleteWorkflow: (initiatorId: string) => void;
    
    // Trigger actions
    updateTriggerCondition: (nodeId: string, conditionPath: string[], uuid: string, state: string, positive?: boolean) => void;
    toggleTriggerConditionOperator: (nodeId: string, conditionPath: string[]) => void;
    removeTriggerCondition: (nodeId: string, conditionPath: string[]) => void;
    addTriggerCondition: (nodeId: string, conditionPath: string[]) => void;
    updateTriggerTriggerOn: (nodeId: string, triggerOn: "change" | "frame") => void;
    
    // Workflow management actions
    addNodeToWorkflow: (initiatorId: string, nodeId: string) => void;
    removeNodeFromWorkflow: (initiatorId: string, nodeId: string) => void;
    
    // Case node management actions
    createCaseNode: (parentNodeId: string, nodeType: "raceCase" | "switchCase", caseData?: any) => void;
    removeCaseNode: (caseNodeId: string, parentNodeId: string) => void;
    
    
    // Change tracking methods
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
    | { type: "delete"; payload: string }
    | { type: "createBasisNode"; payload: { nodeType: BasisNodeType; nodeName: string } }
    | { type: "createWorkflowNode"; payload: { nodeType: WorkflowNodeType; then: string | undefined; initiatorId: string; from?: string; insertBetween?: { sourceId: string; targetId: string }; config?: WorkflowNodeConfig } }
    | { type: "createWorkflowInitiator"; payload: { nodeType: "trigger" | "receiver"; nodeName: string } }
    | { type: "createActionNode"; payload: { basisType: "team" | "display" | "function" | "signal"; basisNode: string; actionType: string; initiatorId: string; config?: ActionNodeConfig } }
    | { type: "openNode"; payload?: string }
    | { type: "closeNode"; payload: string }
    | { type: "toggleModal"; payload?: boolean }
    | { type: "setCamera"; payload: { x: number; y: number; zoom: number } }
    | { type: "setNodeView"; payload: "list" | "graph" }
    | { type: "setActiveTab"; payload: string }
    | { type: "pinWorkflow"; payload: string }
    | { type: "unpinWorkflow"; payload: string }
    | { type: "togglePinWorkflow"; payload: string }
    | { type: "deleteWorkflow"; payload: string }
    | { type: "clearChanges" }
    | { type: "markSaved" }
    | { type: "initializeNodeHashes" }
    | { type: "addCodeUpdate"; payload: string }
    | { type: "clearCodeUpdates" }
    | { type: "updateNode"; payload: { nodeId: string; node: RecursivePartial<WorkspaceNode> } }
    | { type: "updateCode"; payload: { codeUuid: string; code: Partial<WorkspaceCode> } }
    | { type: "initializeWorkflows" }
    | { type: "setActiveWorkflow"; payload: string }
    | { type: "toggleWorkflowNodeActive"; payload: { workflowId: string; nodeId: string } }
    | { type: "updateNodeName"; payload: { nodeId: string; nodeName: string } }

    | { type: "updateTriggerCondition"; payload: { nodeId: string; conditionPath: string[]; uuid: string; state: string; positive?: boolean } }
    | { type: "toggleTriggerConditionOperator"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "removeTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "addTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "updateTriggerTriggerOn"; payload: { nodeId: string; triggerOn: "change" | "frame" } }
    | { type: "addNodeToWorkflow"; payload: { initiatorId: string; nodeId: string } }
    | { type: "removeNodeFromWorkflow"; payload: { initiatorId: string; nodeId: string } }
    | { type: "createCaseNode"; payload: { parentNodeId: string; nodeType: "raceCase" | "switchCase"; caseData?: any } }
    | { type: "removeCaseNode"; payload: { caseNodeId: string; parentNodeId: string } }