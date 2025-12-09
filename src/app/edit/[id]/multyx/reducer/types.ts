import type { ChangeTracker } from "./changes";
import type {
    WorkspaceNode as ServerWorkspaceNode,
    WorkspaceNodeType,
    BasisNodeType,
    WorkflowNodeType,
    DisplayNodeType,
} from "~/server/workspace/nodes";
import type { Workspace as WorkspaceModel } from "~/server/db/schema";

export * from "~/server/workspace/nodes";

export type NodeTabType = "events" | "control" | "loops" | "other" | "objects";

export type WorkspaceTriggerCondition = {
    uuid: string;
    state: string;
    positive: boolean;
    and: WorkspaceTriggerCondition | null;
    or: WorkspaceTriggerCondition | null;
};

// Base type for WorkspaceNode
type WorkspaceNodeBase = {
    nodeId: string;
    nodeName: string;
    workspaceId: number;
}

export type WorkflowGroupTab = {
    id: string;
    label: string;
    type: "workflowGroup";
    headIds: string[];
    headPositions: Record<string, { x: number; y: number }>;
};

export type DisplayTab = {
    id: string;
    label: string;
    type: "display";
    nodes: WorkspaceNode[];
};

export type Tab = WorkflowGroupTab | DisplayTab;

// WorkspaceNode with specific type parameter
export type WorkspaceNode<T extends WorkspaceNodeType = WorkspaceNodeType> = WorkspaceNodeBase & {
    nodeType: T;
    node: Extract<ServerWorkspaceNode<T>, { nodeType: T }>["node"];
}

export type WorkspaceCodeBase = {
    uuid: string;
    references: string[];
    language: "ts" | "js" | "html" | "css";
    async: boolean;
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

// Configuration types for node creation
export type WorkflowNodeConfig = {
    functionUuid?: string;
    expression?: string;
    displayId?: string;
    iterableExpression?: string;
    body?: string;
    context?: { name: string; type: string } | null;
    initialRaceFunction?: string;
    condition?: WorkspaceTriggerCondition;
    triggerOn?: "change" | "frame";
    signalName?: string;
    sendExpression?: string;
};

export type ActionNodeConfig = {
    context?: { name: string; type: string };
};

export type EditorState = {
    gameId: number;
    template: WorkspaceModel["template"];

    nodes: Record<string, WorkspaceNode>;
    codes: Record<string, WorkspaceCode>; // uuid to code

    currentNode: WorkspaceNode | undefined; // the active node
    activeComponentId: string | undefined;

    tabs: Record<string, Tab>; // tabId to Tab
    activeTab: string; // the active tab ID
    pinnedTabIds: string[]; // list of tabIds that are pinned
    activeNodeTab: NodeTabType; // the active node palette tab

    modalOpen: boolean; // true if the modal overlay is open

    saving: boolean; // true if going through saving logic / requests
    opening: boolean; // true if opening a file and sending requests

    cameraX: number; // x position of camera
    cameraY: number; // y position of camera
    cameraZoom: number; // zoom level of camera

    error?: string;
    success?: string;

    testerRunning: boolean; // true if the game tester is currently running

    // Change tracking
    changeTracker: ChangeTracker;
    
    // New save tracking
    nodeHashes: Map<string, string>; // nodeId to hash
    codeHashes: Map<string, string>; // codeUuid to hash (initial hash when code was loaded)
    nodeDeletions: Set<string>; // node IDs that have been deleted
    groupHash?: string; // hash of workflow groups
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
    openNode: (nodeId?: string, autoOpenCodeIfApplicable?: boolean) => void;
    delete: (nodeId: string) => void;
    closeNode: (nodeId: string) => void;
    createBasisNode: (nodeType: BasisNodeType, nodeName: string, nodeId?: string) => void;
    createWorkflowNode: (nodeType: WorkflowNodeType, then: string | undefined, initiatorId: string, from?: string, insertBetween?: { sourceId: string, targetId: string }, config?: WorkflowNodeConfig, nodeName?: string, targetField?: "then" | "body", nodeId?: string) => void;
    createWorkflowInitiator: (nodeType: "trigger" | "receiver", nodeName: string, groupId?: string) => void;
    createActionNode: (basisType: "team" | "display" | "function" | "signal", basisNode: string, actionType: string, initiatorId: string, config?: ActionNodeConfig, from?: string) => void;
    createDisplayNode: (nodeType: DisplayNodeType, nodeName: string, parentDisplayId?: string, nodeId?: string) => void;
    updateNode<T extends WorkspaceNodeType>(nodeId: string, node: RecursivePartial<WorkspaceNode<T>>): void;
    updateNodeName: (nodeId: string, nodeName: string) => void;

    // Workflow groups
    createWorkflowGroup: (label?: string) => string;
    addHeadToGroup: (groupId: string, headId: string) => void;
    removeHeadFromGroup: (groupId: string, headId: string) => void;
    updateHeadPosition: (groupId: string, headId: string, x: number, y: number) => void;
    renameGroup: (groupId: string, label: string) => void;
    deleteGroup: (groupId: string) => void;

    // Code actions
    openCode: (codeUuid: string) => void;
    openComponent: (componentId: string) => void;
    load: (codeUuid: string, callback?: () => void) => Promise<void>;
    updateCodeReferences: (codeUuid: string, references: string[]) => void;
    addDisplayAction: (nodeId: string, actionName: string, openEditor?: boolean) => void;
    addDisplayLifecycle: (nodeId: string, lifecycle: "initialize" | "update", openEditor?: boolean) => void;
    
    // Camera actions
    setCamera: (x: number, y: number, zoom: number) => void;
    
    // Tab actions
    setActiveTab: (tabId: string) => void;
    setActiveNodeTab: (tab: NodeTabType) => void;
    pinTab: (tabId: string) => void;
    unpinTab: (tabId: string) => void;
    togglePinTab: (tabId: string) => void;
    deleteTab: (tabId: string) => void;
    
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
    createCaseNode: (parentNodeId: string, nodeType: "raceCase" | "switchCase", caseData?: { functionUuid?: string; caseValue?: string; isDefault?: boolean }) => void;
    removeCaseNode: (caseNodeId: string, parentNodeId: string) => void;
    
    // Display node management actions
    reorderDisplayChildren: (displayNodeId: string, newOrder: string[]) => void;

    // Change tracking methods
    hasUnsavedChanges: () => boolean;
    clearChanges: () => void;
    markSaved: () => void;
    saveChanges: () => Promise<void>;
    
    // Tester actions
    setTesterRunning: (running: boolean) => void;
};

// Internal dispatch action types
export type EditorAction = 
    | { type: "clear" }
    | { type: "error"; payload?: string }
    | { type: "success"; payload?: string }
    | { type: "saved" }
    | { type: "delete"; payload: string }
    | { type: "createBasisNode"; payload: { nodeType: BasisNodeType; nodeName: string; nodeId?: string } }
    | { type: "createWorkflowNode"; payload: { nodeType: WorkflowNodeType; then: string | undefined; initiatorId: string; from?: string; insertBetween?: { sourceId: string; targetId: string }; config?: WorkflowNodeConfig; nodeName?: string; targetField?: "then" | "body"; nodeId?: string } }
    | { type: "createWorkflowInitiator"; payload: { nodeType: "trigger" | "receiver"; nodeName: string; groupId?: string } }
    | { type: "createActionNode"; payload: { basisType: "team" | "display" | "function" | "signal"; basisNode: string; actionType: string; initiatorId: string; config?: ActionNodeConfig; from?: string } }
    | { type: "createDisplayNode"; payload: { nodeType: DisplayNodeType; nodeName: string; parentDisplayId?: string; nodeId?: string } }
    | { type: "openNode"; payload: { nodeId?: string; autoOpenCodeIfApplicable?: boolean } }
    | { type: "closeNode"; payload: string }
    | { type: "toggleModal"; payload?: boolean }

    | { type: "setCamera"; payload: { x: number; y: number; zoom: number } }

    | { type: "setActiveTab"; payload: string }
    | { type: "setActiveNodeTab"; payload: NodeTabType }
    | { type: "pinTab"; payload: string }
    | { type: "unpinTab"; payload: string }
    | { type: "togglePinTab"; payload: string }
    | { type: "deleteTab"; payload: string }
    | { type: "createWorkflowGroup"; payload: { id: string; label: string } }
    | { type: "addHeadToGroup"; payload: { groupId: string; headId: string } }
    | { type: "removeHeadFromGroup"; payload: { groupId: string; headId: string } }
    | { type: "updateHeadPosition"; payload: { groupId: string; headId: string; x: number; y: number } }
    | { type: "renameGroup"; payload: { groupId: string; label: string } }
    | { type: "deleteGroup"; payload: { groupId: string } }

    | { type: "clearChanges" }
    | { type: "markSaved" }
    | { type: "initializeNodeHashes" }
    | { type: "initializeCodeHashes" }
    
    | { type: "openCode"; payload: string }
    | { type: "openComponent"; payload: string }
    | { type: "updateCodeReferences"; payload: { codeUuid: string; references: string[] } }

    | { type: "updateNodeName"; payload: { nodeId: string; nodeName: string } }
    | { type: "updateNode"; payload: { nodeId: string; node: RecursivePartial<WorkspaceNode> } }
    | { type: "addDisplayAction"; payload: { nodeId: string; actionName: string; openEditor?: boolean } }
    | { type: "addDisplayLifecycle"; payload: { nodeId: string; lifecycle: "initialize" | "update"; openEditor?: boolean } }

    | { type: "updateTriggerCondition"; payload: { nodeId: string; conditionPath: string[]; uuid: string; state: string; positive?: boolean } }
    | { type: "toggleTriggerConditionOperator"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "removeTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "addTriggerCondition"; payload: { nodeId: string; conditionPath: string[] } }
    | { type: "updateTriggerTriggerOn"; payload: { nodeId: string; triggerOn: "change" | "frame" } }
    | { type: "addNodeToWorkflow"; payload: { initiatorId: string; nodeId: string } }
    | { type: "removeNodeFromWorkflow"; payload: { initiatorId: string; nodeId: string } }
    | { type: "createCaseNode"; payload: { parentNodeId: string; nodeType: "raceCase" | "switchCase"; caseData?: { functionUuid?: string; caseValue?: string; isDefault?: boolean } } }
    | { type: "removeCaseNode"; payload: { caseNodeId: string; parentNodeId: string } }
    | { type: "reorderDisplayChildren"; payload: { displayNodeId: string; newOrder: string[] } }
    | { type: "setTesterRunning"; payload: boolean }