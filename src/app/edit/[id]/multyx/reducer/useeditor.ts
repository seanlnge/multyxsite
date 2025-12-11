import { useReducer, useRef, useMemo, useEffect } from "react";
import type { WorkspaceTrigger } from "./types";

import type {
    EditorAction, EditorState, EditorStateAPI,
    WorkspaceCode, WorkspaceNode, WorkspaceNodeType, Tab,
    BasisNodeType, WorkflowNodeType,
    WorkflowNodeConfig, RecursivePartial, NodeTabType,
} from "./types";

import { addDeletion, createNodeHash, createCodeHash } from "./changes";
import { api } from "~/trpc/react";
import { createBasisNode, createWorkflowNode, createActionNode } from './generate';
import { isWorkflowNodeType, isWorkflowInitiatorNodeType, GetAllCodes, isNodeType, randomUUID } from "../utils";
import { useTutorialContext } from "../tutorial/provider";
import type { Workspace as WorkspaceModel } from "~/server/db/schema";

// Internal reducer function
function editorReducer(state: EditorState, action: EditorAction): EditorState {
    // Check if reducer action is a tutorial step
    console.log(action);

    switch (action.type) {
        case "clear":
            return { ...state, error: undefined, success: undefined };
        
        case "error":
            return { ...state, error: action.payload ?? "There was an error with that request" };
        
        case "success":
            return { ...state, success: action.payload ?? "Successfully completed request" };
        
        case "saved":
            return { ...state, saving: false, success: "Your code was saved successfully" };
        
        
        case "delete": {
            const nodeId = action.payload;
            if (!(nodeId in state.nodes)) return state;
            
            const nodeToDelete = state.nodes[nodeId];
            if (!nodeToDelete) return state;
            
            const updatedNodes = { ...state.nodes };
            delete updatedNodes[nodeId];
            
            // Initialize tracking variables early
            const updatedCodes = { ...state.codes };
            let updatedChangeTracker = addDeletion(
                state.changeTracker,
                "node",
                nodeId
            );
            const updatedNodeDeletions = new Set(state.nodeDeletions);
            updatedNodeDeletions.add(nodeId);
            
            // Clear "then" field for all nodes that point to the deleted node
            if(isWorkflowNodeType(nodeToDelete.nodeType)) {
                Object.values(updatedNodes).forEach(node => {
                    if(node && "then" in node.node && (node.node as { then?: string }).then === nodeId) {
                        (node.node as { then?: string }).then = undefined;
                    }
                });
            }
            
            // Get all codes associated with the deleted node
            const codesToDelete = GetAllCodes(nodeToDelete);
            codesToDelete.forEach(codeUuid => {
                delete updatedCodes[codeUuid];
            });
            
            // Track code deletions for the main deleted node
            codesToDelete.forEach(codeUuid => {
                updatedChangeTracker = addDeletion(
                    updatedChangeTracker,
                    "code",
                    codeUuid
                );
            });
            
            // Clear currentNode if it was the deleted node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = undefined;
            }
            
            // Handle workflow initiator deletion
            let updatedTabs = state.tabs;
            let updatedActiveTab = state.activeTab;
            let updatedPinnedTabIds = state.pinnedTabIds ?? [];
            
            if (isWorkflowInitiatorNodeType(nodeToDelete.nodeType)) {
                // Remove workflow from workflows
                const { [nodeId]: _removed, ...remainingTabs } = state.tabs;
                void _removed; // Mark as intentionally unused
                updatedTabs = remainingTabs;
                
                // Remove from pinned workflows
                updatedPinnedTabIds = updatedPinnedTabIds.filter((x: string) => x !== nodeId);
                
                // If this workflow tab is currently open, switch to first remaining tab
                if (state.activeTab === nodeId) {
                    const remainingTabIds = Object.keys(state.tabs).filter(id => id !== nodeId);
                    updatedActiveTab = remainingTabIds[0] ?? state.activeTab;
                }
            }
            
            return { 
                ...state, 
                nodes: updatedNodes, 
                codes: updatedCodes,
                currentNode: updatedCurrentNode,
                changeTracker: updatedChangeTracker,
                nodeDeletions: updatedNodeDeletions,
                tabs: updatedTabs,
                activeTab: updatedActiveTab,
                pinnedTabIds: updatedPinnedTabIds,
            };
        }
        
        case "createBasisNode": {
            const { nodeType, nodeName, nodeId } = action.payload;
            
            // Create the new node based on type
            const { node, codes } = createBasisNode(nodeType, nodeName, state.gameId, nodeId);
            if(!node) return state;
            
            // Initialize code hashes as empty strings for new codes so they get marked as changed
            const newCodeHashes = new Map(state.codeHashes);
            codes.forEach(code => {
                newCodeHashes.set(code.uuid, "");
            });
            
            return { 
                ...state, 
                nodes: { ...state.nodes, [node.nodeId]: node as WorkspaceNode }, 
                codes: { ...state.codes, ...Object.fromEntries(codes.map(code => [code.uuid, code])) },
                codeHashes: newCodeHashes,
                currentNode: node as WorkspaceNode,
            };
        }
        
        case "createWorkflowInitiator": {
            const { nodeType, nodeName, groupId: providedGroupId } = action.payload;
            
            // Create the workflow initiator node (trigger)
            const node = createWorkflowNode(nodeType, state.gameId, undefined, nodeName);
            if(!node) return state;
            
            const groupId = providedGroupId ?? randomUUID();
            const existingGroup = state.tabs[groupId];
            const groupTab: Tab = existingGroup && existingGroup.type === "workflowGroup"
                ? {
                    ...existingGroup,
                    headIds: existingGroup.headIds.includes(node.nodeId)
                        ? existingGroup.headIds
                        : [...existingGroup.headIds, node.nodeId],
                    headPositions: { ...existingGroup.headPositions, [node.nodeId]: existingGroup.headPositions[node.nodeId] ?? { x: 0, y: 0 } }
                }
                : {
                    id: groupId,
                    label: existingGroup?.label ?? node.nodeName,
                    type: "workflowGroup",
                    headIds: [node.nodeId],
                    headPositions: { [node.nodeId]: { x: 0, y: 0 } },
            };
            
            // Add to nodes and groups
            const updatedNodes = { ...state.nodes, [node.nodeId]: node as WorkspaceNode };
            const updatedTabs = { ...state.tabs, [groupId]: groupTab };
            
            // Set as active workflow group
            return {
                ...state,
                nodes: updatedNodes,
                tabs: updatedTabs,
                activeTab: groupId
            };
        }
        
        case "createWorkflowNode": {
            const { nodeType, then, from, insertBetween, config, nodeName: providedNodeName, targetField = "then", nodeId: providedNodeId } = action.payload;
            
            // Generate a unique name for the node
            const generatedName = providedNodeName ?? nodeType.charAt(0).toUpperCase() + nodeType.slice(1);
            
            // Create the new node based on type
            const node = createWorkflowNode(nodeType, state.gameId, then, generatedName, config, providedNodeId);
            if(!node) return state;

            // Start building the updated nodes object
            const updatedNodes = { ...state.nodes, [node.nodeId]: node as WorkspaceNode };
            // If the new node contains an inline code object (e.g., script), create a WorkspaceCode entry
            const updatedCodes = { ...state.codes } as Record<string, WorkspaceCode>;
            const newCodeHashes = new Map(state.codeHashes);

            const codes = GetAllCodes(node);
            codes.forEach(codeUuid => {
                if (!updatedCodes[codeUuid]) {
                    updatedCodes[codeUuid] = {
                        code: "// Script: " + node.nodeName + "\n\n",
                        initialCode: "// Script: " + node.nodeName + "\n\n",
                        url: "",
                        uuid: codeUuid,
                        fromNode: node.nodeId,
                        persistent: false,
                        codeName: "Script",
                        references: [],
                        language: "ts",
                        async: false,
                    };
                    // Initialize code hash as empty string for new code so it gets marked as changed
                    newCodeHashes.set(codeUuid, "");
                }
            });

            // If insertBetween is specified, insert the node between source and target
            if(insertBetween) {
                const { sourceId, targetId } = insertBetween;
                const sourceNode = state.nodes[sourceId];
                if(sourceNode) {
                    const updatedSourceNode = { ...sourceNode } as typeof sourceNode;
                    if (targetField === "body" && "body" in updatedSourceNode.node) {
                        updatedSourceNode.node = { ...updatedSourceNode.node, body: node.nodeId } as typeof updatedSourceNode.node;
                    } else if("then" in updatedSourceNode.node) {
                        updatedSourceNode.node = { ...updatedSourceNode.node };
                        updatedSourceNode.node.then = node.nodeId;
                    }
                    updatedNodes[sourceId] = updatedSourceNode;
                }
                // The new node points to the target
                const updatedNewNode = { ...node };
                // For nodes with then, set as a string
                (updatedNewNode.node as object & { then: string }).then = targetId;
                updatedNodes[node.nodeId] = updatedNewNode as WorkspaceNode;
                
                return {
                    ...state,
                    nodes: updatedNodes,
                    codes: updatedCodes,
                    codeHashes: newCodeHashes,
                    currentNode: updatedNewNode as WorkspaceNode
                };
            }
            // If "from" is specified, update that node's "then" field to point to the new node
            else if(from) {
                const fromNode = state.nodes[from];
                if(fromNode) {
                    const updatedFromNode = { ...fromNode };
                    if (targetField === "body" && "body" in updatedFromNode.node) {
                        updatedFromNode.node = { ...updatedFromNode.node, body: node.nodeId } as typeof updatedFromNode.node;
                    } else {
                        updatedFromNode.node = { ...updatedFromNode.node };
                        // @ts-expect-error - Dynamic node type handling
                        updatedFromNode.node.then = node.nodeId;
                    }
                    updatedNodes[from] = updatedFromNode;
                }
            }

            return {
                ...state,
                nodes: updatedNodes,
                codes: updatedCodes,
                codeHashes: newCodeHashes,
            };
        }

        case "createActionNode": {
            const { basisType, basisNode, actionType, config, from } = action.payload;
            
            // Get the basis node to determine its name
            const basisNodeObj = state.nodes[basisNode];
            if (!basisNodeObj) return state;
            
            // Create the action node
            const { node, codes: newCodes } = createActionNode(basisType, basisNode, basisNodeObj.nodeName, actionType, state.gameId, undefined, config);
            if (!node) return state;
            
            // Start building the updated nodes object
            const updatedNodes = { ...state.nodes, [node.nodeId]: node as WorkspaceNode };
            const updatedCodes = { ...state.codes };
            const newCodeHashes = new Map(state.codeHashes);
            newCodes.forEach(code => {
                updatedCodes[code.uuid] = code;
                // Initialize code hash as empty string for new code so it gets marked as changed
                newCodeHashes.set(code.uuid, "");
            });
            
            // If "from" is specified, update that node's "then" field to point to the new node
            if (from) {
                const fromNode = state.nodes[from];
                if (fromNode) {
                    const updatedFromNode = { ...fromNode };
                    updatedFromNode.node = { ...updatedFromNode.node };
                    // @ts-expect-error - Dynamic node type handling
                    updatedFromNode.node.then = node.nodeId;
                    updatedNodes[from] = updatedFromNode;
                }
            }
            
            return {
                ...state,
                nodes: updatedNodes,
                codes: updatedCodes,
                codeHashes: newCodeHashes,
                currentNode: node
            };
        }

        case "openNode": {
            const { nodeId, autoOpenCodeIfApplicable } = action.payload;
            const node = nodeId 
                ? state.nodes[nodeId]
                : state.nodes[Object.keys(state.nodes)[0] ?? ""];

            if (!node) return { ...state, error: "No nodes found" };
            
            if(autoOpenCodeIfApplicable && isNodeType(node, "script")) {
                return { 
                    ...state, 
                    currentNode: node,
                    activeComponentId: node.node.code.uuid,
                };
            } else {
                return { 
                    ...state, 
                    currentNode: node,
                    activeComponentId: nodeId,
                };
            }
        }

        case "openCode": {
            const codeUuid = action.payload;
            const code = state.codes[codeUuid];
            if (!code) return { ...state, error: "Code not found" };

            // Find the node that owns this code
            const ownerNode = Object.values(state.nodes).find(node => {
                // Check script nodes
                if (isNodeType(node, "script")) {
                    return node.node.code.uuid === codeUuid;
                }
                return false;
            });

            return { 
                ...state, 
                activeComponentId: codeUuid,
                currentNode: ownerNode ?? state.currentNode
            };
        }
        
        case "openComponent": {
            const componentId = action.payload;
            return { 
                ...state, 
                activeComponentId: componentId
            };
        }
        
        case "updateCodeReferences": {
            const { codeUuid, references } = action.payload;
            
            // Update the code object in state
            const stateCode = state.codes[codeUuid];
            if (stateCode) {
                stateCode.references = references;
            }
            
            // Find the node that owns this code and update its code object's references
            for (const node of Object.values(state.nodes)) {
                // Check script nodes
                if (isNodeType(node, "script")) {
                    if (node.node.code.uuid === codeUuid) {
                        node.node.code.references = references;
                        break;
                    }
                }
            }
            
            return state;
        }
        
        case "closeNode": {
            const nodeId = action.payload;
            if (!state.nodes[nodeId]) return state;
            
            const nodeToClose = state.nodes[nodeId];
            if (!nodeToClose) return state;
            
            // Clear currentNode if it was the closed node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = undefined;
            }
            
            return { 
                ...state, 
                currentNode: updatedCurrentNode,
            };
        }
        
        case "toggleModal":
            return { ...state, modalOpen: action.payload ?? !state.modalOpen };
        
        case "setCamera":
            return { 
                ...state, 
                cameraX: action.payload.x, 
                cameraY: action.payload.y, 
                cameraZoom: action.payload.zoom 
            };
        
        case "setActiveTab": {
            const tabId = action.payload;
            const tab = state.tabs[tabId];

            if(tab?.type === "workflowGroup") {
                const headId = tab.headIds[0];
                state.currentNode = headId ? state.nodes[headId] : undefined;
                state.activeComponentId = headId;
            } else if(tab?.type === "display") {
                state.currentNode = state.nodes[tab.id];
                state.activeComponentId = tab.id;
            }
            return { ...state, activeTab: tabId };
        }
        case "pinTab": {
            const tabId = action.payload;
            const tab = state.tabs[tabId];
            if (!tab || tab.type !== "workflowGroup") return state;
            if (state.pinnedTabIds?.includes(tabId)) return state;
            const pinnedTabIds = [...(state.pinnedTabIds ?? []), tabId];
            return { ...state, pinnedTabIds };
        }
        case "unpinTab": {
            const tabId = action.payload;
            const pinnedTabIds = (state.pinnedTabIds ?? []).filter(x => x !== tabId);
            return { ...state, pinnedTabIds };
        }
        case "togglePinTab": {
            const tabId = action.payload;
            const tab = state.tabs[tabId];
            if (!tab || tab.type !== "workflowGroup") return state;
            const current = state.pinnedTabIds ?? [];
            const isPinned = current.includes(tabId);
            const pinnedTabIds = isPinned ? current.filter(x => x !== tabId) : [...current, tabId];
            return { ...state, pinnedTabIds };
        }
        case "deleteTab": {
            const tabId = action.payload;
            const tab = state.tabs[tabId];
            if (!tab) return state;

            const pinnedTabIds = (state.pinnedTabIds ?? []).filter(x => x !== tabId);
            const updatedTabs = { ...state.tabs };
            delete updatedTabs[tabId];
            const remainingTabIds = Object.keys(updatedTabs);
            const activeTab = state.activeTab === tabId ? (remainingTabIds[0] ?? state.activeTab) : state.activeTab;

            return { ...state, tabs: updatedTabs, pinnedTabIds, activeTab };
        }

        case "createWorkflowGroup": {
            const { id, label } = action.payload;
            const newTab: Tab = {
                id,
                label,
                type: "workflowGroup",
                headIds: [],
                headPositions: {},
            };
            return { ...state, tabs: { ...state.tabs, [id]: newTab }, activeTab: id };
        }

        case "addHeadToGroup": {
            const { groupId, headId } = action.payload;
            const tab = state.tabs[groupId];
            if (!tab || tab.type !== "workflowGroup") return state;
            if (tab.headIds.includes(headId)) return state;
            const updatedTab: Tab = {
                ...tab,
                headIds: [...tab.headIds, headId],
                headPositions: { ...tab.headPositions, [headId]: tab.headPositions[headId] ?? { x: 0, y: 0 } },
            };
            return { ...state, tabs: { ...state.tabs, [groupId]: updatedTab } };
        }

        case "removeHeadFromGroup": {
            const { groupId, headId } = action.payload;
            const tab = state.tabs[groupId];
            if (!tab || tab.type !== "workflowGroup") return state;
            const nextHeadIds = tab.headIds.filter(id => id !== headId);
            const { [headId]: _removed, ...restPositions } = tab.headPositions;
            const updatedTab: Tab = { ...tab, headIds: nextHeadIds, headPositions: restPositions };
            let nextTabs: Record<string, Tab> = { ...state.tabs, [groupId]: updatedTab };
            let nextPinned = state.pinnedTabIds?.filter(x => x !== groupId) ?? [];
            let nextActive = state.activeTab;
            if (nextHeadIds.length === 0) {
                delete nextTabs[groupId];
                const remainingTabIds = Object.keys(nextTabs);
                nextActive = state.activeTab === groupId ? (remainingTabIds[0] ?? state.activeTab) : state.activeTab;
                nextPinned = nextPinned.filter(x => x !== groupId);
            }
            return { ...state, tabs: nextTabs, pinnedTabIds: nextPinned, activeTab: nextActive };
        }

        case "updateHeadPosition": {
            const { groupId, headId, x, y } = action.payload;
            const tab = state.tabs[groupId];
            if (!tab || tab.type !== "workflowGroup") return state;
            const updatedTab: Tab = {
                ...tab,
                headPositions: { ...tab.headPositions, [headId]: { x, y } },
            };
            return { ...state, tabs: { ...state.tabs, [groupId]: updatedTab } };
        }

        case "renameGroup": {
            const { groupId, label } = action.payload;
            const tab = state.tabs[groupId];
            if (!tab || tab.type !== "workflowGroup") return state;
            const updatedTab: Tab = { ...tab, label };
            return { ...state, tabs: { ...state.tabs, [groupId]: updatedTab } };
        }

        case "deleteGroup": {
            const { groupId } = action.payload;
            if (!state.tabs[groupId]) return state;
            const updatedTabs = { ...state.tabs };
            delete updatedTabs[groupId];
            const pinnedTabIds = (state.pinnedTabIds ?? []).filter(x => x !== groupId);
            const remainingTabIds = Object.keys(updatedTabs);
            const activeTab = state.activeTab === groupId ? (remainingTabIds[0] ?? state.activeTab) : state.activeTab;
            return { ...state, tabs: updatedTabs, pinnedTabIds, activeTab };
        }
        
        case "clearChanges": {
            return {
                ...state,
                changeTracker: {
                    nodeDeletions: new Set(),
                    codeDeletions: new Set(),
                    hasUnsavedChanges: false,
                },
            };
        }
        
        case "markSaved": {
            return {
                ...state,
                changeTracker: {
                    ...state.changeTracker,
                    hasUnsavedChanges: false,
                },
            };
        }
        
        case "initializeNodeHashes": {
            const nodeHashes = new Map<string, string>();
            Object.values(state.nodes).forEach(node => {
                const nodeData = JSON.stringify(node);
                const hash = createNodeHash(nodeData);
                nodeHashes.set(node.nodeId, hash);
            });
            const workflowGroups = Object.values(state.tabs)
                .filter((tab): tab is Tab & { type: "workflowGroup" } => tab.type === "workflowGroup")
                .map(tab => ({
                    id: tab.id,
                    label: tab.label,
                    headIds: tab.headIds,
                    headPositions: tab.headPositions,
                }));
            const groupHash = createNodeHash(JSON.stringify(workflowGroups));
            
            return {
                ...state,
                nodeHashes,
                groupHash,
            };
        }
        
        case "initializeCodeHashes": {
            const codeHashes = new Map<string, string>();
            Object.values(state.codes).forEach(code => {
                if (code.code !== null) {
                    const hash = createCodeHash(code.code);
                    codeHashes.set(code.uuid, hash);
        }
            });
            
            return {
                ...state,
                codeHashes,
            };
        }
        
        case "updateNode": {
            const { nodeId, node } = action.payload;
            const toUpdate = state.nodes[nodeId];
            if (!toUpdate) return state;

            // Copy all leaf properties from node to toUpdate
            type RecursiveRecord = { [key: string]: RecursiveRecord | string | number | boolean | undefined };
            function recurseUpdate(into: RecursiveRecord, from: RecursiveRecord) {
                for(const key in from) {
                    if(typeof from[key] === "object" && from[key] !== null && from[key] !== undefined) {
                        into[key] ??= {};
                        recurseUpdate(into[key] as RecursiveRecord, from[key]);
                    } else if(Object.prototype.hasOwnProperty.call(from, key)) {
                        // Update the property even if it's undefined (for deletions)
                        into[key] = from[key];
                    }
                }
            }
            recurseUpdate(toUpdate as RecursiveRecord, node as RecursiveRecord);
            
            // Create a new nodes object so React detects the change
            return { ...state, nodes: { ...state.nodes } };
        }
        
        case "setActiveTab": {
            return { ...state, activeTab: action.payload };
        }

        case "setActiveNodeTab": {
            return { ...state, activeNodeTab: action.payload };
        }
        
        case "updateNodeName": {
            const { nodeId, nodeName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;
            
            const updatedNode = { ...node, nodeName };
            
            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [nodeId]: updatedNode
                }
            };
        }
        
        case "setTesterRunning": {
            return { ...state, testerRunning: action.payload };
        }
        
        default:
            return state;
    }
}

// Custom hook that provides class-like API
export function useEditorState(
    parsedNodes: Record<string, WorkspaceNode>,
    parsedCodes: Record<string, WorkspaceCode>,
    gameId: number,
    template: WorkspaceModel["template"],
    tabs: Record<string, Tab>,
    initialActiveTab?: string,
) {
    const tutorial = useTutorialContext();

    const initialState: EditorState = {
        gameId,
        template,
        nodes: parsedNodes,
        codes: parsedCodes,

        currentNode: undefined,
        activeComponentId: undefined,

        tabs,
        pinnedTabIds: [],
        activeTab: initialActiveTab ?? Object.keys(tabs)[0] ?? "basis",
        activeNodeTab: "events",

        saving: false,
        opening: false,
        cameraX: 0,
        cameraY: 0,
        cameraZoom: 1,
        error: undefined,
        success: undefined,
        modalOpen: false,
        testerRunning: false,

        changeTracker: {
            nodeDeletions: new Set(),
            codeDeletions: new Set(),
            hasUnsavedChanges: false,
        },
        nodeHashes: new Map<string, string>(),
        codeHashes: new Map<string, string>(),
        nodeDeletions: new Set<string>(),
        groupHash: "",
    };

    // If in tutorial, verify the editor step before dispatching
    // ik this is bad code architecture but it works and is fairly simple
    const thunkDispatchReducer = tutorial.state.isActive ? ((...args: Parameters<typeof editorReducer>) => {
        setTimeout(() => tutorial.verifyEditorStep(args[1]), 100);
        return editorReducer(...args);
    }) : editorReducer;

    const [state, dispatch] = useReducer(thunkDispatchReducer, initialState);

    // Initialize node hashes on first load
    const initializedRef = useRef(false);
    if (!initializedRef.current) {
        dispatch({ type: "initializeNodeHashes" });
        dispatch({ type: "initializeCodeHashes" });
        initializedRef.current = true;
    }

    // tRPC mutation hook
    const saveChangesMutation = api.workspace.saveChanges.useMutation();

    // Keep latest state and mutate function in refs for stable API methods
    const stateRef = useRef(state);
    useEffect(() => {
        stateRef.current = state;
    }, [state]);

    const mutateAsyncRef = useRef(saveChangesMutation.mutateAsync);
    useEffect(() => {
        mutateAsyncRef.current = saveChangesMutation.mutateAsync;
    }, [saveChangesMutation.mutateAsync]);

    // Create stable editor object that depends on dispatch and stateRef
    const editor: EditorStateAPI = useMemo(() => ({
        // Raw dispatch function for direct action dispatching
        dispatch,
        
        // Simple actions
        clear: () => dispatch({ type: "clear" }),
        error: (message?: string) => dispatch({ type: "error", payload: message }),
        success: (message?: string) => dispatch({ type: "success", payload: message }),
        saved: () => dispatch({ type: "saved" }),
        toggleModal: (value?: boolean) => dispatch({ type: "toggleModal", payload: value }),
        
        // Node actions
        openNode: (nodeId?: string, autoOpenCodeIfApplicable = true) => dispatch({ type: "openNode", payload: { nodeId, autoOpenCodeIfApplicable } }),
        delete: (nodeId: string) => dispatch({ type: "delete", payload: nodeId }),
        closeNode: (nodeId: string) => {
            dispatch({ type: "closeNode", payload: nodeId });
        },
        createBasisNode: (nodeType: BasisNodeType, nodeName: string, nodeId?: string) => 
            dispatch({ type: "createBasisNode", payload: { nodeType, nodeName, nodeId } }),
        createWorkflowNode: (nodeType: WorkflowNodeType, then: string | undefined, from?: string, insertBetween?: { sourceId: string, targetId: string }, config?: WorkflowNodeConfig, nodeName?: string, targetField?: "then" | "body", nodeId?: string) => 
            dispatch({ type: "createWorkflowNode", payload: { nodeType, then, from, insertBetween, config, nodeName, targetField, nodeId } }),
        createWorkflowInitiator: (nodeType: "trigger", nodeName: string, groupId?: string) => 
            dispatch({ type: "createWorkflowInitiator", payload: { nodeType, nodeName, groupId } }),
        createActionNode: (basisType: "team" | "object" | "client", basisNode: string, actionType: string, config?: WorkflowNodeConfig, from?: string) => 
            dispatch({ type: "createActionNode", payload: { basisType, basisNode, actionType, config, from } }),
        updateNode: <T extends WorkspaceNodeType>(nodeId: string, node: RecursivePartial<WorkspaceNode<T>>) => 
            dispatch({ type: "updateNode", payload: { nodeId, node } }),
        
        // Load code asynchronously
        load: async (codeUuid: string, callback?: () => void): Promise<void> => {
            const currentState = stateRef.current;
            const codeObject = currentState.codes[codeUuid];
            if (!codeObject) {
                dispatch({ type: "error", payload: "File was not found" });
                return;
            }
            
            if (codeObject.code !== null) {
                callback?.();
                return;
            }
            
            try {
                const response = await fetch(codeObject.url);
                const code = await response.text();
                // Update the code directly (mutable reference)
                codeObject.code = code;
                codeObject.initialCode = code;
                
                // Reinitialize code hashes to include the newly loaded code
                dispatch({ type: "initializeCodeHashes" });
                
                callback?.();
            } catch {
                dispatch({ type: "error", payload: "Failed to load file" });
            }
        },
        openCode: (codeUuid: string) => dispatch({ type: "openCode", payload: codeUuid }),
        openComponent: (componentId: string) => dispatch({ type: "openComponent", payload: componentId }),
        updateCodeReferences: (codeUuid: string, references: string[]) =>
            dispatch({ type: "updateCodeReferences", payload: { codeUuid, references } }),

        updateNodeName: (nodeId: string, nodeName: string) => 
            dispatch({ type: "updateNodeName", payload: { nodeId, nodeName } }),

        // Tab actions
        pinTab: (tabId: string) => 
            dispatch({ type: "pinTab", payload: tabId }),
        unpinTab: (tabId: string) => 
            dispatch({ type: "unpinTab", payload: tabId }),
        togglePinTab: (tabId: string) => 
            dispatch({ type: "togglePinTab", payload: tabId }),
        deleteTab: (tabId: string) => 
            dispatch({ type: "deleteTab", payload: tabId }),
        createWorkflowGroup: (label?: string) => {
            const id = randomUUID();
            dispatch({ type: "createWorkflowGroup", payload: { id, label: label ?? "Workflow Group" } });
            return id;
        },
        addHeadToGroup: (groupId: string, headId: string) =>
            dispatch({ type: "addHeadToGroup", payload: { groupId, headId } }),
        removeHeadFromGroup: (groupId: string, headId: string) =>
            dispatch({ type: "removeHeadFromGroup", payload: { groupId, headId } }),
        updateHeadPosition: (groupId: string, headId: string, x: number, y: number) =>
            dispatch({ type: "updateHeadPosition", payload: { groupId, headId, x, y } }),
        renameGroup: (groupId: string, label: string) =>
            dispatch({ type: "renameGroup", payload: { groupId, label } }),
        deleteGroup: (groupId: string) =>
            dispatch({ type: "deleteGroup", payload: { groupId } }),
        
        // Camera actions
        setCamera: (x: number, y: number, zoom: number) => 
            dispatch({ type: "setCamera", payload: { x, y, zoom } }),
        
        // Tab actions
        setActiveTab: (tabId: string) => 
            dispatch({ type: "setActiveTab", payload: tabId }),
        setActiveNodeTab: (tab: NodeTabType) =>
            dispatch({ type: "setActiveNodeTab", payload: tab }),
        
        hasUnsavedChanges: () => {
            const currentState = stateRef.current;
            // Check if there are node deletions
            if (currentState.nodeDeletions.size > 0) {
                return true;
            }
            
            // Check if any nodes have changed by comparing hashes
            for (const [nodeId, node] of Object.entries(currentState.nodes)) {
                const nodeData = JSON.stringify(node);
                const currentHash = createNodeHash(nodeData);
                const originalHash = currentState.nodeHashes.get(nodeId);
                
                if (!originalHash || originalHash !== currentHash) {
                    return true;
                }
            }
            
            // Check if any nodes were deleted
            for (const [nodeId] of currentState.nodeHashes) {
                if (!currentState.nodes[nodeId]) {
                    return true;
                }
            }
            
            // Check if any codes have changed by comparing hashes
            for (const [codeUuid, code] of Object.entries(currentState.codes)) {
                if (code.code !== null) {
                    const currentHash = createCodeHash(code.code);
                    const originalHash = currentState.codeHashes.get(codeUuid);
                    
                    if (originalHash && originalHash !== currentHash) {
                        return true;
                    }
                }
            }

            // Check workflow groups hash
            const workflowGroups = Object.values(currentState.tabs)
                .filter((tab): tab is Tab & { type: "workflowGroup" } => tab.type === "workflowGroup")
                .map(tab => ({
                    id: tab.id,
                    label: tab.label,
                    headIds: tab.headIds,
                    headPositions: tab.headPositions,
                }));
            const currentGroupHash = createNodeHash(JSON.stringify(workflowGroups));
            if (!currentState.groupHash || currentState.groupHash !== currentGroupHash) {
                return true;
            }
            
            return false;
        },
        clearChanges: () => dispatch({ type: "clearChanges" }),
        markSaved: () => dispatch({ type: "markSaved" }),
        
        // Tester actions
        setTesterRunning: (running: boolean) => dispatch({ type: "setTesterRunning", payload: running }),
        
        // Save changes to server
        saveChanges: async () => {
            const currentState = stateRef.current;
            // Calculate which nodes have changed
            const changedNodes: WorkspaceNode[] = [];
            const currentHashes = new Map<string, string>();
            
            // Find changed codes by rehashing and comparing
            const codeUpdates: string[] = [];
            Object.values(currentState.codes).forEach(code => {
                if (code.code !== null) {
                    const currentHash = createCodeHash(code.code);
                    const originalHash = currentState.codeHashes.get(code.uuid);
                    
                    // If code has changed (hash differs) or is new (no original hash), add to updates
                    if (!originalHash || originalHash !== currentHash) {
                        codeUpdates.push(code.uuid);
                    }
                }
            });
            
            // Create current hashes
            Object.values(currentState.nodes).forEach(node => {
                const nodeData = JSON.stringify(node);
                const hash = createNodeHash(nodeData);
                currentHashes.set(node.nodeId, hash);
                
                // Check if node has changed
                const originalHash = currentState.nodeHashes.get(node.nodeId);
                if(!originalHash || originalHash !== hash) {
                    changedNodes.push(node);
                }
            });
            
            // Get deletions (nodes that were in original hashes but not in current nodes)
            const deletions: string[] = [];
            currentState.nodeHashes.forEach((hash, nodeId) => {
                if (!currentState.nodes[nodeId]) {
                    deletions.push(nodeId);
                }
            });
            
            const workflowGroups = Object.values(currentState.tabs)
                .filter((tab): tab is Tab & { type: "workflowGroup" } => tab.type === "workflowGroup")
                .map(tab => ({
                    id: tab.id,
                    label: tab.label,
                    headIds: tab.headIds,
                    headPositions: tab.headPositions,
                }));
            const currentGroupHash = createNodeHash(JSON.stringify(workflowGroups));
            const groupsChanged = !currentState.groupHash || currentState.groupHash !== currentGroupHash;
            
            const allowedNodeTypes = new Set([
                "team",
                "object",
                "client",
                "trigger",
                "loop",
                "if",
                "script",
                "action",
            ]);
            const invalidNodes = changedNodes.filter((n) => !allowedNodeTypes.has(n.nodeType));
            if (invalidNodes.length > 0) {
                console.error("Invalid node types detected while saving:", invalidNodes.map((n) => ({ nodeId: n.nodeId, nodeType: n.nodeType })));
                dispatch({ type: "error", payload: `Cannot save: invalid node types ${invalidNodes.map((n) => n.nodeType).join(", ")}` });
                return;
            }

            if (changedNodes.length === 0 && deletions.length === 0 && codeUpdates.length === 0 && !groupsChanged) {
                return; // Nothing to save
            }
            
            try {
                const result = await mutateAsyncRef.current({
                    workspaceId: currentState.gameId,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
                    additions: changedNodes as any,
                    deletions: deletions,
                    codeUpdates: codeUpdates,
                    workflowGroups,
                });

                if (result.success) {
                    // Handle code uploads
                    if (result.codeUploadUrls) {
                        // Upload code files to S3
                        const uploadPromises = Object.entries(result.codeUploadUrls).map(async ([codeUuid, presignedUrl]) => {
                            const codeObject = currentState.codes[codeUuid];
                            if (codeObject?.code !== null && codeObject?.code !== undefined) {
                                // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
                                const response = await fetch(presignedUrl as string, {
                                    method: 'PUT',
                                    body: codeObject.code,
                                    headers: { 'Content-Type': 'application/x-typescript' }
                                });

                                console.log(response);
                                if (!response.ok) {
                                    throw new Error(`Failed to upload code ${codeUuid}: ${response.statusText}`);
                                }
                            }
                        });
                        
                        await Promise.all(uploadPromises);
                    }
                    
                    // Update node hashes and code hashes with current hashes
                    dispatch({ type: "initializeNodeHashes" });
                    dispatch({ type: "initializeCodeHashes" });
                    dispatch({ type: "markSaved" });
                    dispatch({ type: "success", payload: "Changes saved successfully" });
                } else {
                    throw new Error(result.errors?.join(', ') ?? 'Failed to save changes');
                }
            } catch {
                dispatch({ type: "error", payload: "Failed to save changes" });
            }
        },
    }), [dispatch]);

    return {
        state,
        editor
    };
}