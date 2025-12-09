import { useReducer, useRef, useMemo, useEffect } from "react";
import type { WorkspaceTrigger, WorkspaceReceiver, WorkspaceTriggerCondition } from "./types";

import type {
    EditorAction, EditorState, EditorStateAPI,
    WorkspaceCode, WorkspaceNode, WorkspaceNodeType, Tab,
    BasisNodeType, WorkflowNodeType, DisplayNodeType,
    WorkflowNodeConfig, ActionNodeConfig, RecursivePartial, NodeTabType,
} from "./types";

import { addDeletion, createNodeHash, createCodeHash } from "./changes";
import { api } from "~/trpc/react";
import { createBasisNode, createWorkflowNode, createRaceCaseNode, createSwitchCaseNode, createActionNode, createDisplayNode, createDisplayActionCode } from './generate';
import { isWorkflowNodeType, isWorkflowInitiatorNodeType, GetAllCodes, isNodeType, randomUUID, isDisplayNodeType } from "../utils";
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
            
            // If deleting a switch or race node, delete all its cases and orphan their children
            if (isNodeType(nodeToDelete, "switch") || isNodeType(nodeToDelete, "race")) {
                const cases = nodeToDelete.node.cases;
                
                // For each case node, orphan its children and delete it
                cases.forEach((caseNodeId: string) => {
                    const caseNode = updatedNodes[caseNodeId];
                    if (!caseNode) return;
                    
                    // Orphan children: find nodes that point to this case node via "then"
                    if (isWorkflowNodeType(caseNode.nodeType)) {
                Object.values(updatedNodes).forEach(node => {
                    if (node && "then" in node.node && (node.node as { then?: string }).then === caseNodeId) {
                        (node.node as { then?: string }).then = undefined;
                                }
                            });
                    }
                    
                    // Delete the case node
                    delete updatedNodes[caseNodeId];
                    
                    // Track case node deletion
                    updatedChangeTracker = addDeletion(
                        updatedChangeTracker,
                        "node",
                        caseNodeId
                    );
                    updatedNodeDeletions.add(caseNodeId);
                    
                    // Get and delete codes associated with the case node
                    const caseCodesToDelete = GetAllCodes(caseNode);
                    caseCodesToDelete.forEach(codeUuid => {
                        delete updatedCodes[codeUuid];
                        updatedChangeTracker = addDeletion(
                            updatedChangeTracker,
                            "code",
                            codeUuid
                        );
                    });
                });
            }
            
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
                
                // If this workflow tab is currently open, switch to basis tab
                if (state.activeTab === nodeId) {
                    updatedActiveTab = "basis";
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
            
            // Create the workflow initiator node (trigger or receiver)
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
            const { nodeType, then, initiatorId, from, insertBetween, config, nodeName: providedNodeName, targetField = "then", nodeId: providedNodeId } = action.payload;
            
            let generatedName = providedNodeName ?? nodeType.charAt(0).toUpperCase() + nodeType.slice(1);
            
            const initiatorNode = state.nodes[initiatorId];
            if (initiatorNode && isWorkflowInitiatorNodeType(initiatorNode.nodeType)) {
                const workflowNodeIds = (initiatorNode as WorkspaceNode<"trigger" | "receiver">).node.workflowNodes ?? [];
                const existingNodes = workflowNodeIds
                    .map((id: string) => state.nodes[id])
                    .filter((n): n is WorkspaceNode => Boolean(n))
                    .filter((node: WorkspaceNode) => isNodeType(node, nodeType));
                if (existingNodes.length > 0) {
                    generatedName = `${generatedName}${existingNodes.length + 1}`;
                }
            }
            
            // Create the new node based on type
            const node = createWorkflowNode(nodeType, state.gameId, then, generatedName, config, providedNodeId);
            if(!node) return state;

            if(nodeType == "switch") {
                const caseNode = createSwitchCaseNode(node.nodeId, undefined, true, state.gameId, "Default");
                state.nodes[caseNode.nodeId] = caseNode;
                (node as WorkspaceNode<"switch">).node.cases.push(caseNode.nodeId);
            } else if(nodeType == "race") {
                // Create race case with the initial function if provided
                const initialFunction = config?.initialRaceFunction ?? "";
                const caseNode = createRaceCaseNode(node.nodeId, initialFunction, false, state.gameId, "Race Case");
                state.nodes[caseNode.nodeId] = caseNode;
                (node as WorkspaceNode<"race">).node.cases.push(caseNode.nodeId);
            }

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
                    // For random nodes, push to array; for others, set body/then
                    if (isNodeType(updatedSourceNode, "random")) {
                        updatedSourceNode.node = { ...updatedSourceNode.node, cases: [...updatedSourceNode.node.cases, node.nodeId], weight: [...updatedSourceNode.node.weight, 1] };
                    } else if (targetField === "body" && "body" in updatedSourceNode.node) {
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
                
                // Register the node with the workflow if initiatorId is provided
                if(initiatorId) {
                    const initiatorNode = updatedNodes[initiatorId];
                    if(initiatorNode && ["trigger", "receiver"].includes(initiatorNode.nodeType)) {
                        const initNode = (initiatorNode.node as WorkspaceTrigger | WorkspaceReceiver);
                        // Only add to workflowNodes if not already present
                        if (!initNode.workflowNodes.includes(node.nodeId)) {
                            initNode.workflowNodes.push(node.nodeId);
                        }
                    }
                }
                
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
                    // For random nodes, push to array; for others, set body/then
                    if (isNodeType(updatedFromNode, "random")) {
                        updatedFromNode.node = {
                            ...updatedFromNode.node,
                            cases: [...updatedFromNode.node.cases, node.nodeId],
                            weight: [...updatedFromNode.node.weight, 1]
                        };
                    } else if (targetField === "body" && "body" in updatedFromNode.node) {
                        updatedFromNode.node = { ...updatedFromNode.node, body: node.nodeId } as typeof updatedFromNode.node;
                    } else {
                        updatedFromNode.node = { ...updatedFromNode.node };
                        // @ts-expect-error - Dynamic node type handling
                        updatedFromNode.node.then = node.nodeId;
                        
                    }
                    updatedNodes[from] = updatedFromNode;
                }
            }

            if(initiatorId) {
                const initiatorNode = updatedNodes[initiatorId];
                if(initiatorNode && ["trigger", "receiver"].includes(initiatorNode.nodeType)) {
                    const initNode = (initiatorNode.node as WorkspaceTrigger | WorkspaceReceiver);
                    // Only add to workflowNodes if not already present
                    if (!initNode.workflowNodes.includes(node.nodeId)) {
                        initNode.workflowNodes.push(node.nodeId);
                    }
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
            const { basisType, basisNode, actionType, initiatorId, config, from } = action.payload;
            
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
                    // For random nodes, push to array; for others, set as string
                    if (isNodeType(updatedFromNode, "random")) {
                        updatedFromNode.node = {
                            ...updatedFromNode.node,
                            cases: [...updatedFromNode.node.cases, node.nodeId],
                            weight: [...updatedFromNode.node.weight, 1]
                        };
                    } else {
                        updatedFromNode.node = { ...updatedFromNode.node };
                        // @ts-expect-error - Dynamic node type handling
                        updatedFromNode.node.then = node.nodeId;
                        
                    }
                    updatedNodes[from] = updatedFromNode;
                }
            }
            
            // Register the node with the workflow if initiatorId is provided
            if (initiatorId) {
                const initiatorNode = updatedNodes[initiatorId];
                if (initiatorNode && ["trigger", "receiver"].includes(initiatorNode.nodeType)) {
                    const initNode = (initiatorNode.node as WorkspaceTrigger | WorkspaceReceiver);
                    // Only add to workflowNodes if not already present
                    if (!initNode.workflowNodes.includes(node.nodeId)) {
                        initNode.workflowNodes.push(node.nodeId);
                    }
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

        case "createDisplayNode": {
            const { nodeType, nodeName, parentDisplayId, nodeId } = action.payload;
            const node = createDisplayNode(nodeType, state.gameId, nodeName, nodeId);
            if(!node) return state;
            
            // If nodeType is "display", create a new tab (like workflow initiators)
            if (nodeType === "display") {
                const updatedNodes = { ...state.nodes, [node.nodeId]: node };
                const updatedTabs = { ...state.tabs, [node.nodeId]: {
                    id: node.nodeId,
                    label: node.nodeName,
                    type: "display",
                    nodes: []
                } as Tab };
                return { ...state, nodes: updatedNodes, tabs: updatedTabs, activeTab: node.nodeId };
            }
            
            // For other display node types, add as child to parent display node
            if (!parentDisplayId) {
                return { ...state, error: "Parent display ID required for child display nodes" };
            }
            
            const parentNode = state.nodes[parentDisplayId];
            if (!parentNode || !isNodeType(parentNode, "display")) {
                return { ...state, error: "Invalid parent display node" };
            }
            
            // Add to nodes
            const updatedNodes = { ...state.nodes, [node.nodeId]: node };
            
            // Add to parent's children array
            const updatedParentNode = {
                ...parentNode,
                node: {
                    ...parentNode.node,
                    children: [...parentNode.node.children, node.nodeId]
                }
            };
            updatedNodes[parentDisplayId] = updatedParentNode;
            
            // Add to tab's nodes array
            const updatedTab = state.tabs[parentDisplayId];
            if (updatedTab && updatedTab.type === "display") {
                const updatedTab2 = {
                    ...updatedTab,
                    nodes: [...updatedTab.nodes, node]
                };
                return {
                    ...state,
                    nodes: updatedNodes,
                    tabs: { ...state.tabs, [parentDisplayId]: updatedTab2 },
                    currentNode: node
                };
            }
            
            return { ...state, nodes: updatedNodes, currentNode: node };
        }
        
        case "openNode": {
            const { nodeId, autoOpenCodeIfApplicable } = action.payload;
            const node = nodeId 
                ? state.nodes[nodeId]
                : state.nodes[Object.keys(state.nodes)[0] ?? ""];

            if (!node) return { ...state, error: "No nodes found" };
            
            if(autoOpenCodeIfApplicable && (isNodeType(node, "function") || isNodeType(node, "state") || isNodeType(node, "script"))) {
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
                // Check function, state, and script nodes
                if (isNodeType(node, "function") || isNodeType(node, "state") || isNodeType(node, "script")) {
                    return node.node.code.uuid === codeUuid;
                }
                
                // Check display node actions (initialize, update, and custom actions)
                if (isDisplayNodeType(node.nodeType)) {
                    const displayNode = node as WorkspaceNode<DisplayNodeType>;
                    const nodeData = displayNode.node;
                    
                    // Check initialize
                    if (nodeData.initialize?.uuid === codeUuid) {
                        return true;
                    }
                    
                    // Check update
                    if (nodeData.update?.uuid === codeUuid) {
                        return true;
                    }
                    
                    // Check actions
                    const actions = nodeData.actions;
                    if (actions) {
                        for (const action of Object.values(actions)) {
                            if (action && action.uuid === codeUuid) {
                                return true;
                            }
                        }
                    }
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
                // Check function, state, and script nodes
                if (isNodeType(node, "function") || isNodeType(node, "state") || isNodeType(node, "script")) {
                    if (node.node.code.uuid === codeUuid) {
                        node.node.code.references = references;
                        break;
                    }
                }
                
                // Check display node actions (initialize, update, and custom actions)
                if (isDisplayNodeType(node.nodeType)) {
                    const displayNode = node as WorkspaceNode<DisplayNodeType>;
                    const nodeData = displayNode.node;
                    
                    // Check initialize
                    if (nodeData.initialize?.uuid === codeUuid) {
                        nodeData.initialize.references = references;
                        break;
                    }
                    
                    // Check update
                    if (nodeData.update?.uuid === codeUuid) {
                        nodeData.update.references = references;
                        break;
                    }
                    
                    // Check actions
                    const actions = nodeData.actions;
                    if (actions) {
                        for (const action of Object.values(actions)) {
                            if (action && action.uuid === codeUuid) {
                                action.references = references;
                                break;
                            }
                        }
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
            const activeTab = state.activeTab === tabId ? "basis" : state.activeTab;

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
                nextActive = state.activeTab === groupId ? "basis" : state.activeTab;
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
            const activeTab = state.activeTab === groupId ? "basis" : state.activeTab;
            return { ...state, tabs: updatedTabs, pinnedTabIds, activeTab };
        }
        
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
            
            // Check if the condition tree now references a client node
            const hasClientReference = (cond: WorkspaceTriggerCondition | null): boolean => {
                if (!cond) return false;
                if (cond.uuid === "client") return true;
                return hasClientReference(cond.and) || hasClientReference(cond.or);
            };
            
            const referencesClient = hasClientReference(updatedTrigger.condition);
            
            // Add or remove context block based on client reference
            if (referencesClient && !updatedTrigger.context) {
                updatedTrigger.context = { name: "Client", type: "Client" };
            } else if (!referencesClient && updatedTrigger.context) {
                // Remove context if no longer referencing client
                updatedTrigger.context = undefined;
            }
            
            const updatedNodes = { ...state.nodes };
            updatedNodes[nodeId] = updatedNode;
            
            return { 
                ...state, 
                nodes: updatedNodes,
            };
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
            
            return { 
                ...state, 
                nodes: updatedNodes,
            };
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

            return { 
                ...state, 
                nodes: updatedNodes,
            };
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
            for (const pathPart of conditionPath) {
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
                state.nodes[uuid]?.nodeType === "team" || uuid === "client" || uuid === "multyx"
            );
            const randomNode = availableNodes[Math.floor(Math.random() * availableNodes.length)] ?? "client";
            
            const getAvailableStates = (uuid: string) => {
                if(uuid === "client" || uuid === "multyx") {
                    return ["join", "leave", "update"];
                }
                const node = state.nodes[uuid];
                if(node?.nodeType === "team") {
                    return ["join", "leave", "update"];
                }
                return ["join"];
            };
            
            const availableStates = getAvailableStates(randomNode);
            const randomState = Array.isArray(availableStates) 
                ? availableStates[Math.floor(Math.random() * availableStates.length)] ?? "join"
                : "join";
            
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

            return { 
                ...state, 
                nodes: updatedNodes,
            };
        }
        
        case "updateTriggerTriggerOn": {
            const { nodeId, triggerOn } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Update the triggerOn field
            (node.node as WorkspaceTrigger).triggerOn = triggerOn;

            return { ...state };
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
        
        case "addDisplayAction": {
            const { nodeId, actionName, openEditor = true } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || !isDisplayNodeType(node.nodeType)) return state;
            
            // Generate UUID for the code
            const codeUuid = randomUUID();
            
            // Create the code entry using the helper function
            const codeEntry = createDisplayActionCode(nodeId, node.nodeName, actionName, codeUuid);
            
            // Update the node to add the action
            const updatedNodes = { ...state.nodes };
            const updatedNode = { ...node };
            const updatedNodeData = (updatedNode as WorkspaceNode<Exclude<DisplayNodeType, "display">>).node;
            
            if (!updatedNodeData.actions) {
                updatedNodeData.actions = {};
            }
            updatedNodeData.actions[actionName as keyof typeof updatedNodeData.actions] = {
                uuid: codeUuid,
                references: [],
                language: "js",
                async: false
            };
            
            updatedNode.node = updatedNodeData;
            updatedNodes[nodeId] = updatedNode;
            
            // Add the code to the codes state
            const updatedCodes = { ...state.codes, [codeUuid]: codeEntry };
            
            // Initialize code hash as empty string for new code so it gets marked as changed
            const newCodeHashes = new Map(state.codeHashes);
            newCodeHashes.set(codeUuid, "");
            
            // If openEditor is true, set activeComponentId to open the code editor
            const newState = {
                ...state,
                nodes: updatedNodes,
                codes: updatedCodes,
                codeHashes: newCodeHashes,
                ...(openEditor ? { activeComponentId: codeUuid } : {})
            };
            
            return newState;
        }
        
        case "addDisplayLifecycle": {
            const { nodeId, lifecycle, openEditor = true } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || !isDisplayNodeType(node.nodeType)) return state;
            
            // Generate UUID for the code
            const codeUuid = randomUUID();
            
            // Create the code entry
            const defaultCode = `// ${node.nodeName}.${lifecycle}\n// Add your ${lifecycle} logic here\n\n`;
            const codeEntry: WorkspaceCode = {
                code: defaultCode,
                initialCode: "",
                url: "",
                uuid: codeUuid,
                fromNode: nodeId,
                persistent: false,
                codeName: `${node.nodeName}.${lifecycle}`,
                references: [],
                language: "js",
                async: false
            };
            
            // Update the node to add the lifecycle code
            const updatedNodes = { ...state.nodes };
            const updatedNode = { ...node };
            const updatedNodeData = (updatedNode as WorkspaceNode<DisplayNodeType>).node;
            
            updatedNodeData[lifecycle] = {
                uuid: codeUuid,
                references: [],
                language: "js",
                async: false
            };
            
            updatedNode.node = updatedNodeData;
            updatedNodes[nodeId] = updatedNode;
            
            // Add the code to the codes state
            const updatedCodes = { ...state.codes, [codeUuid]: codeEntry };
            
            // Initialize code hash as empty string for new code so it gets marked as changed
            const newCodeHashes = new Map(state.codeHashes);
            newCodeHashes.set(codeUuid, "");
            
            // If openEditor is true, set activeComponentId to open the code editor
            const newState = {
                ...state,
                nodes: updatedNodes,
                codes: updatedCodes,
                codeHashes: newCodeHashes,
                ...(openEditor ? { activeComponentId: codeUuid } : {})
            };
            
            return newState;
        }
        
        case "addNodeToWorkflow": {
            const { initiatorId, nodeId } = action.payload;
            const initiatorNode = state.nodes[initiatorId];
            if (!initiatorNode || !["trigger", "receiver"].includes(initiatorNode.nodeType)) return state;
            
            const updatedNode = { ...initiatorNode };
            const nodeData = updatedNode.node as WorkspaceTrigger | WorkspaceReceiver;
            if (!nodeData.workflowNodes) {
                nodeData.workflowNodes = [];
            }
            if (!nodeData.workflowNodes.includes(nodeId)) {
                nodeData.workflowNodes.push(nodeId);
            }
            
            const updatedNodes = { ...state.nodes, [initiatorId]: updatedNode };
            return { ...state, nodes: updatedNodes };
        }
        
        case "removeNodeFromWorkflow": {
            const { initiatorId, nodeId } = action.payload;
            const initiatorNode = state.nodes[initiatorId];
            if (!initiatorNode || !["trigger", "receiver"].includes(initiatorNode.nodeType)) return state;
            
            const updatedNode = { ...initiatorNode };
            const nodeData = updatedNode.node as WorkspaceTrigger | WorkspaceReceiver;
            if (nodeData.workflowNodes) {
                nodeData.workflowNodes = nodeData.workflowNodes.filter((id: string) => id !== nodeId);
            }
            
            const updatedNodes = { ...state.nodes, [initiatorId]: updatedNode };
            return { ...state, nodes: updatedNodes };
        }
        
        case "createCaseNode": {
            const { parentNodeId, nodeType, caseData } = action.payload;
            if(!caseData?.functionUuid && !caseData?.caseValue) return state;

            const parentNode = state.nodes[parentNodeId];
            if (!parentNode || !isNodeType(parentNode, "race") && !isNodeType(parentNode, "switch")) return state;
            
            // Auto-generate node name based on type and existing count
            const existingCases = parentNode.node.cases || [];
            const existingCount = existingCases.length;
            const nodeName = nodeType === "raceCase" 
                ? `RaceCase${existingCount + 1}`
                : `SwitchCase${existingCount + 1}`;
            
            // Create the case node
            const caseNode = nodeType === "raceCase" 
                ? createRaceCaseNode(parentNodeId, caseData?.functionUuid ?? "", caseData?.isDefault ?? false, state.gameId, nodeName)
                : createSwitchCaseNode(parentNodeId, caseData?.caseValue ?? undefined, caseData?.isDefault ?? false, state.gameId, nodeName);
            
            // Update parent's cases array
            const updatedParentNode = {
                ...parentNode,
                node: {
                    ...parentNode.node,
                    cases: [...parentNode.node.cases, caseNode.nodeId]
                }
            };
            
            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [parentNodeId]: updatedParentNode as WorkspaceNode,
                    [caseNode.nodeId]: caseNode as WorkspaceNode
                }
            };
        }
        
        case "removeCaseNode": {
            const { caseNodeId, parentNodeId } = action.payload;
            const parentNode = state.nodes[parentNodeId];
            if (!parentNode || !isNodeType(parentNode, "race") && !isNodeType(parentNode, "switch")) return state;
            
            // Remove case from parent's cases array
            const updatedCases = parentNode.node.cases.filter((id: string) => id !== caseNodeId);
            const updatedParentNode = {
                ...parentNode,
                node: {
                    ...parentNode.node,
                    cases: updatedCases
                }
            };
            
            // Remove case node from nodes
            const { [caseNodeId]: _removed, ...remainingNodes } = state.nodes;
            void _removed; // Mark as intentionally unused
            
            // Track deletion
            const nodeDeletions = new Set(state.nodeDeletions);
            nodeDeletions.add(caseNodeId);
            
            return {
                ...state,
                nodes: {
                    ...remainingNodes,
                    [parentNodeId]: updatedParentNode as WorkspaceNode
                },
                nodeDeletions
            };
        }
        
        case "reorderDisplayChildren": {
            const { displayNodeId, newOrder } = action.payload;
            const displayNode = state.nodes[displayNodeId];
            if (!displayNode || displayNode.nodeType !== "display") return state;
            
            // Update children array order
            const updatedDisplayNode = {
                ...displayNode,
                node: {
                    ...displayNode.node,
                    children: newOrder
                }
            };
            
            // Update z-index for each child node based on new order
            const updatedNodes = { ...state.nodes, [displayNodeId]: updatedDisplayNode as WorkspaceNode };
            
            newOrder.forEach((childId, index) => {
                const childNode = updatedNodes[childId];
                if (childNode && "position" in childNode.node) {
                    updatedNodes[childId] = {
                        ...childNode,
                        node: {
                            ...childNode.node,
                            position: {
                                ...childNode.node.position,
                                zIndex: index
                            }
                        }
                    } as WorkspaceNode;
                }
            });
            
            return { ...state, nodes: updatedNodes };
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
        activeTab: "basis",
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
        createWorkflowNode: (nodeType: WorkflowNodeType, then: string | undefined, initiatorId: string, from?: string, insertBetween?: { sourceId: string, targetId: string }, config?: WorkflowNodeConfig, nodeName?: string, targetField?: "then" | "body", nodeId?: string) => 
            dispatch({ type: "createWorkflowNode", payload: { nodeType, then, initiatorId, from, insertBetween, config, nodeName, targetField, nodeId } }),
        createWorkflowInitiator: (nodeType: "trigger" | "receiver", nodeName: string, groupId?: string) => 
            dispatch({ type: "createWorkflowInitiator", payload: { nodeType, nodeName, groupId } }),
        createActionNode: (basisType: "team" | "display" | "function" | "signal", basisNode: string, actionType: string, initiatorId: string, config?: ActionNodeConfig, from?: string) => 
            dispatch({ type: "createActionNode", payload: { basisType, basisNode, actionType, initiatorId, config, from } }),
        createDisplayNode: (nodeType: DisplayNodeType, nodeName: string, parentDisplayId?: string, nodeId?: string) => 
            dispatch({ type: "createDisplayNode", payload: { nodeType, nodeName, parentDisplayId, nodeId } }),
        updateNode: <T extends WorkspaceNodeType>(nodeId: string, node: RecursivePartial<WorkspaceNode<T>>) => 
            dispatch({ type: "updateNode", payload: { nodeId, node } }),
        
        // Workflow management actions
        addNodeToWorkflow: (initiatorId: string, nodeId: string) => 
            dispatch({ type: "addNodeToWorkflow", payload: { initiatorId, nodeId } }),
        removeNodeFromWorkflow: (initiatorId: string, nodeId: string) => 
            dispatch({ type: "removeNodeFromWorkflow", payload: { initiatorId, nodeId } }),
        
        // Case node management actions
        createCaseNode: (parentNodeId: string, nodeType: "raceCase" | "switchCase", caseData?: { functionUuid?: string; caseValue?: string; isDefault?: boolean }) =>
            dispatch({ type: "createCaseNode", payload: { parentNodeId, nodeType, caseData } }),
        removeCaseNode: (caseNodeId: string, parentNodeId: string) =>
            dispatch({ type: "removeCaseNode", payload: { caseNodeId, parentNodeId } }),
        
        // Display node management actions
        reorderDisplayChildren: (displayNodeId: string, newOrder: string[]) =>
            dispatch({ type: "reorderDisplayChildren", payload: { displayNodeId, newOrder } }),
        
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
        addDisplayAction: (nodeId: string, actionName: string, openEditor?: boolean) =>
            dispatch({ type: "addDisplayAction", payload: { nodeId, actionName, openEditor } }),
        addDisplayLifecycle: (nodeId: string, lifecycle: "initialize" | "update", openEditor?: boolean) =>
            dispatch({ type: "addDisplayLifecycle", payload: { nodeId, lifecycle, openEditor } }),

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
        
        // Trigger actions
        updateTriggerCondition: (nodeId: string, conditionPath: string[], uuid: string, state: string, positive?: boolean) => 
            dispatch({ type: "updateTriggerCondition", payload: { nodeId, conditionPath, uuid, state, positive } }),
        toggleTriggerConditionOperator: (nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "toggleTriggerConditionOperator", payload: { nodeId, conditionPath } }),
        removeTriggerCondition: (nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "removeTriggerCondition", payload: { nodeId, conditionPath } }),
        addTriggerCondition: (nodeId: string, conditionPath: string[]) => 
            dispatch({ type: "addTriggerCondition", payload: { nodeId, conditionPath } }),
        updateTriggerTriggerOn: (nodeId: string, triggerOn: "change" | "frame") => 
            dispatch({ type: "updateTriggerTriggerOn", payload: { nodeId, triggerOn } }),
        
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
                "state",
                "function",
                "client",
                "display",
                "canvas",
                "text",
                "button",
                "image",
                "box",
                "input",
                "race",
                "switch",
                "trigger",
                "call",
                "receiver",
                "raceCase",
                "switchCase",
                "random",
                "loop",
                "if",
                "director",
                "script",
                "action",
                "signal",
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