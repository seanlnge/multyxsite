import { useReducer, useRef, useMemo, useEffect } from "react";
import type { WorkspaceTrigger, WorkspaceReceiver } from "~/lib/types";
import type { EditorAction, EditorState, EditorStateAPI, BasisNodeType, WorkspaceCode, WorkspaceNode, WorkflowNodeType, WorkflowTab, WorkflowNode, WorkflowNodeConfig, ActionNodeConfig, RecursivePartial, NodeType } from "./types";
import { addDeletion, createNodeHash } from "./changes";
import { api } from "~/trpc/react";
import { createBasisNode, createWorkflowNode, createRaceCaseNode, createSwitchCaseNode, createActionNode } from './generate';
import { findWorkflowFromNode, isWorkflowNode, isWorkflowInitiator } from "../utils";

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
        
        case "saved":
            return { ...state, saving: false, success: "Your code was saved successfully" };
        
        
        case "delete": {
            const nodeId = action.payload;
            if (!(nodeId in state.nodes)) return state;
            
            const nodeToDelete = state.nodes[nodeId];
            if (!nodeToDelete) return state;
            
            const updatedNodes = { ...state.nodes };
            delete updatedNodes[nodeId];
            
            // Clear "then" field for all nodes that point to the deleted node
            if(isWorkflowNode(nodeToDelete.nodeType)) {
                const workflow = findWorkflowFromNode(
                    nodeToDelete as WorkflowNode,
                    Object.values(state.workflows)
                );

                // If deleting a race or switch node, also delete all case nodes
                if (nodeToDelete.nodeType === "race" || nodeToDelete.nodeType === "switch") {
                    const cases = (nodeToDelete.node as any).cases || [];
                    cases.forEach((caseId: string) => {
                        delete updatedNodes[caseId];
                    });
                }

                workflow?.workflowNodeIds.forEach(id => {
                    const node = state.nodes[id];
                    if(node && "then" in node.node && node.node.then == id) {
                        node.node.then = undefined;
                        updatedNodes[node.nodeId] = { ...node };
                    }
                });

                if(workflow) {
                    workflow.workflowNodeIds = workflow.workflowNodeIds.filter(id => id !== nodeToDelete.nodeId);
                }
            }
            
            // Get all codes associated with the deleted node
            const codesToDelete = [];
            if("code" in nodeToDelete.node && nodeToDelete.node.code !== null) {
                codesToDelete.push(nodeToDelete.node.code.uuid);
            }
            
            // Remove the codes from the codes record
            const updatedCodes = { ...state.codes };
            codesToDelete.forEach(codeUuid => {
                delete updatedCodes[codeUuid];
            });
            
            // Clear currentNode if it was the deleted node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = undefined;
            }
            
            // Track the deletion using the new system
            let updatedChangeTracker = addDeletion(
                state.changeTracker,
                "node",
                nodeId
            );
            
            // Track code deletions
            codesToDelete.forEach(codeUuid => {
                updatedChangeTracker = addDeletion(
                    updatedChangeTracker,
                    "code",
                    codeUuid
                );
            });
            
            // Add to node deletions for new save system
            const updatedNodeDeletions = new Set(state.nodeDeletions);
            updatedNodeDeletions.add(nodeId);
            
            // Handle workflow initiator deletion
            let updatedWorkflows = state.workflows;
            let updatedActiveTab = state.activeTab;
            let updatedActiveWorkflow = state.activeWorkflow;
            let updatedPinnedWorkflowIds = state.pinnedWorkflowIds ?? [];
            
            if (isWorkflowInitiator(nodeToDelete.nodeType)) {
                // Remove workflow from workflows
                const { [nodeId]: _removed, ...remainingWorkflows } = state.workflows;
                updatedWorkflows = remainingWorkflows;
                
                // Remove from pinned workflows
                updatedPinnedWorkflowIds = updatedPinnedWorkflowIds.filter(x => x !== nodeId);
                
                // If this workflow tab is currently open, switch to basis tab
                if (state.activeTab === nodeId) {
                    updatedActiveTab = "basis";
                    updatedActiveWorkflow = undefined;
                } else if (state.activeWorkflow === nodeId) {
                    updatedActiveWorkflow = undefined;
                }
            }
            
            return { 
                ...state, 
                nodes: updatedNodes, 
                codes: updatedCodes,
                currentNode: updatedCurrentNode,
                changeTracker: updatedChangeTracker,
                nodeDeletions: updatedNodeDeletions,
                workflows: updatedWorkflows,
                activeTab: updatedActiveTab,
                activeWorkflow: updatedActiveWorkflow,
                pinnedWorkflowIds: updatedPinnedWorkflowIds,
            };
        }
        
        case "createBasisNode": {
            const { nodeType, nodeName } = action.payload;
            
            // Create the new node based on type
            const { node, codes } = createBasisNode(nodeType, nodeName, state.gameId);
            if(!node) return state;
            
            return { 
                ...state, 
                nodes: { ...state.nodes, [node.nodeId]: node as WorkspaceNode }, 
                codes: { ...state.codes, ...Object.fromEntries(codes.map(code => [code.uuid, code])) },
                currentNode: node as WorkspaceNode,
            };
        }
        
        case "createWorkflowInitiator": {
            const { nodeType, nodeName } = action.payload;
            
            // Create the workflow initiator node (trigger or receiver)
            const node = createWorkflowNode(nodeType, state.gameId, undefined, nodeName);
            if(!node) return state;
            
            // Create a workflow tab for this initiator
            const newWorkflowTab: WorkflowTab = {
                initiatorId: node.nodeId,
                initiatorName: node.nodeName,
                workflowNodeIds: [],
                activeWorkflowNodes: new Set<string>()
            };
            
            // Add to nodes and workflows
            const updatedNodes = { ...state.nodes, [node.nodeId]: node as WorkspaceNode };
            const updatedWorkflows = { ...state.workflows, [node.nodeId]: newWorkflowTab };
            
            // Set as active workflow
            return {
                ...state,
                nodes: updatedNodes,
                workflows: updatedWorkflows,
                activeWorkflow: node.nodeId
            };
        }
        
        case "createWorkflowNode": {
            const { nodeType, then, initiatorId, from, insertBetween, config } = action.payload;
            
            // Get the active workflow to count existing nodes of this type
            const activeWorkflow = state.workflows[state.activeWorkflow ?? ""];
            let nodeName = nodeType.charAt(0).toUpperCase() + nodeType.slice(1);
            
            if (activeWorkflow) {
                // Count existing nodes of this type in the workflow
                const existingNodes = activeWorkflow.workflowNodeIds
                    .map(id => state.nodes[id])
                    .filter(node => node?.nodeType === nodeType);
                
                if (existingNodes.length > 0) {
                    nodeName = `${nodeName}${existingNodes.length + 1}`;
                }
            }
            
            // Create the new node based on type
            const node = createWorkflowNode(nodeType, state.gameId, then, nodeName, config);
            if(!node) return state;

            if(nodeType == "switch") {
                const caseNode = createSwitchCaseNode(node.nodeId, undefined, true, state.gameId, "Default");
                state.nodes[caseNode.nodeId] = caseNode;
                (node as WorkflowNode<"switch">).node.cases.push(caseNode.nodeId);
            } else if(nodeType == "race") {
                // Create race case with the initial function if provided
                const initialFunction = config?.initialRaceFunction || "";
                const caseNode = createRaceCaseNode(node.nodeId, initialFunction, false, state.gameId, "Race Case");
                state.nodes[caseNode.nodeId] = caseNode;
                (node as WorkflowNode<"race">).node.cases.push(caseNode.nodeId);
            }

            // Start building the updated nodes object
            const updatedNodes = { ...state.nodes, [node.nodeId]: node as WorkspaceNode };
            // If the new node contains an inline code object (e.g., script), create a WorkspaceCode entry
            let updatedCodes = { ...state.codes } as Record<string, WorkspaceCode>;
            const anyNode: any = node.node as any;
            if (anyNode && typeof anyNode === 'object' && 'code' in anyNode && anyNode.code?.uuid) {
                const codeUuid: string = anyNode.code.uuid;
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
                }
            }

            // If insertBetween is specified, insert the node between source and target
            if(insertBetween) {
                const { sourceId, targetId } = insertBetween;
                const sourceNode = state.nodes[sourceId];
                if(sourceNode && "then" in sourceNode.node) {
                    const updatedSourceNode = { ...sourceNode };
                    (updatedSourceNode.node as any).then = node.nodeId;
                    updatedNodes[sourceId] = updatedSourceNode;
                }
                // The new node points to the target
                const updatedNewNode = { ...node };
                (updatedNewNode.node as any).then = targetId;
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
                        
                        // Update workflow tab with the new node
                        const updatedWorkflow = state.workflows[initiatorId];
                        if(updatedWorkflow) {
                            const updatedWorkflowTab = {
                                ...updatedWorkflow,
                                workflowNodeIds: updatedWorkflow.workflowNodeIds.includes(node.nodeId) 
                                    ? updatedWorkflow.workflowNodeIds 
                                    : [...updatedWorkflow.workflowNodeIds, node.nodeId]
                            };
                            return {
                                ...state,
                                nodes: updatedNodes,
                                codes: updatedCodes,
                                workflows: { ...state.workflows, [initiatorId]: updatedWorkflowTab },
                                currentNode: updatedNewNode as WorkspaceNode
                            };
                        }
                    }
                }
                
                return {
                    ...state,
                    nodes: updatedNodes,
                    codes: updatedCodes,
                    currentNode: updatedNewNode as WorkspaceNode
                };
            }
            // If "from" is specified, update that node's "then" field to point to the new node
            else if(from) {
                const fromNode = state.nodes[from];
                if(fromNode) {
                    const updatedFromNode = { ...fromNode };
                    (updatedFromNode.node as any).then = node.nodeId;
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
                    
                    // Update workflow tab with the new node
                    const updatedWorkflow = state.workflows[initiatorId];
                    if(updatedWorkflow) {
                        const updatedWorkflowTab = {
                            ...updatedWorkflow,
                            workflowNodeIds: updatedWorkflow.workflowNodeIds.includes(node.nodeId) 
                                ? updatedWorkflow.workflowNodeIds 
                                : [...updatedWorkflow.workflowNodeIds, node.nodeId]
                        };
                        return {
                            ...state,
                            nodes: updatedNodes,
                            codes: updatedCodes,
                            workflows: { ...state.workflows, [initiatorId]: updatedWorkflowTab }
                        };
                    }
                }
            }
            
            return {
                ...state,
                nodes: updatedNodes,
                codes: updatedCodes,
            };
        }

        case "createActionNode": {
            const { basisType, basisNode, actionType, initiatorId, config } = action.payload;
            
            // Get the basis node to determine its name
            const basisNodeObj = state.nodes[basisNode];
            if (!basisNodeObj) return state;
            
            // Create the action node
            const { node, codes: newCodes } = createActionNode(basisType, basisNode, basisNodeObj.nodeName, actionType, state.gameId, undefined, config);
            if (!node) return state;
            
            // Start building the updated nodes object
            const updatedNodes = { ...state.nodes, [node.nodeId]: node as WorkspaceNode };
            const updatedCodes = { ...state.codes };
            newCodes.forEach(code => {
                updatedCodes[code.uuid] = code;
            });
            
            // Register the node with the workflow if initiatorId is provided
            if (initiatorId) {
                const initiatorNode = updatedNodes[initiatorId];
                if (initiatorNode && ["trigger", "receiver"].includes(initiatorNode.nodeType)) {
                    const initNode = (initiatorNode.node as WorkspaceTrigger | WorkspaceReceiver);
                    // Only add to workflowNodes if not already present
                    if (!initNode.workflowNodes.includes(node.nodeId)) {
                        initNode.workflowNodes.push(node.nodeId);
                    }
                    
                    // Update workflow tab with the new node
                    const updatedWorkflow = state.workflows[initiatorId];
                    if (updatedWorkflow) {
                        const updatedWorkflowTab = {
                            ...updatedWorkflow,
                            workflowNodeIds: updatedWorkflow.workflowNodeIds.includes(node.nodeId) 
                                ? updatedWorkflow.workflowNodeIds 
                                : [...updatedWorkflow.workflowNodeIds, node.nodeId]
                        };
                        return {
                            ...state,
                            nodes: updatedNodes,
                            codes: updatedCodes,
                            workflows: { ...state.workflows, [initiatorId]: updatedWorkflowTab },
                            currentNode: node
                        };
                    }
                }
            }
            
            return {
                ...state,
                nodes: updatedNodes,
                codes: updatedCodes,
                currentNode: node
            };
        }
        
        case "openNode": {
            const nodeId = action.payload;
            const node = nodeId 
                ? state.nodes[nodeId]
                : state.nodes[Object.keys(state.nodes)[0] ?? ""];

            if (!node) return { ...state, error: "No nodes found" };
            
            return { 
                ...state, 
                currentNode: node,
            };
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
        
        case "setNodeView":
            return { ...state, nodeView: action.payload };
        
        case "setActiveTab": {
            const tabId = action.payload;
            // If switching to a workflow tab (not "basis"), also update activeWorkflow
            const newActiveWorkflow = tabId === "basis" ? undefined : tabId;
            return { ...state, activeTab: tabId, activeWorkflow: newActiveWorkflow };
        }
        case "pinWorkflow": {
            const id = action.payload;
            if (state.pinnedWorkflowIds?.includes(id)) return state;
            const pinnedWorkflowIds = [...(state.pinnedWorkflowIds ?? []), id];
            return { ...state, pinnedWorkflowIds };
        }
        case "unpinWorkflow": {
            const id = action.payload;
            const pinnedWorkflowIds = (state.pinnedWorkflowIds ?? []).filter(x => x !== id);
            return { ...state, pinnedWorkflowIds };
        }
        case "togglePinWorkflow": {
            const id = action.payload;
            const current = state.pinnedWorkflowIds ?? [];
            const isPinned = current.includes(id);
            const pinnedWorkflowIds = isPinned ? current.filter(x => x !== id) : [...current, id];
            return { ...state, pinnedWorkflowIds };
        }
        case "deleteWorkflow": {
            const initiatorId = action.payload;
            const workflow = state.workflows[initiatorId];
            if (!workflow) return state;

            const nodesToDelete = new Set<string>();
            nodesToDelete.add(initiatorId);
            workflow.workflowNodeIds.forEach(id => nodesToDelete.add(id));
            workflow.workflowNodeIds.forEach(id => {
                const wfNode = state.nodes[id];
                if (!wfNode) return;
                if (wfNode.nodeType === "switch" || wfNode.nodeType === "race") {
                    const cases = (wfNode.node as any).cases || [];
                    cases.forEach((caseId: string) => nodesToDelete.add(caseId));
                }
            });

            const updatedNodes: Record<string, WorkspaceNode> = {} as any;
            Object.values(state.nodes).forEach(n => {
                if (nodesToDelete.has(n.nodeId)) return;
                const copy = { ...n } as WorkspaceNode;
                if ("then" in copy.node && (copy.node as any).then && nodesToDelete.has((copy.node as any).then)) {
                    (copy.node as any).then = undefined;
                }
                if ((copy.nodeType === "switch" || copy.nodeType === "race") && Array.isArray((copy.node as any).cases)) {
                    (copy.node as any).cases = (copy.node as any).cases.filter((id: string) => !nodesToDelete.has(id));
                }
                updatedNodes[copy.nodeId] = copy;
            });

            const { [initiatorId]: _removed, ...remainingWorkflows } = state.workflows;
            const pinnedWorkflowIds = (state.pinnedWorkflowIds ?? []).filter(x => x !== initiatorId);

            return {
                ...state,
                nodes: updatedNodes,
                workflows: remainingWorkflows,
                activeWorkflow: state.activeWorkflow === initiatorId ? undefined : state.activeWorkflow,
                activeTab: state.activeTab === initiatorId ? "basis" : state.activeTab,
                pinnedWorkflowIds,
            };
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
            const hasClientReference = (cond: any): boolean => {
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
            
            return {
                ...state,
                nodeHashes,
            };
        }
        
        case "addCodeUpdate": {
            const updatedCodeUpdates = new Set(state.codeUpdates);
            updatedCodeUpdates.add(action.payload);
            
            return {
                ...state,
                codeUpdates: updatedCodeUpdates,
            };
        }
        
        case "clearCodeUpdates": {
            return {
                ...state,
                codeUpdates: new Set<string>(),
            };
        }
        
        case "updateNode": {
            const { nodeId, node } = action.payload;
            const toUpdate = state.nodes[nodeId];
            if (!toUpdate) return state;

            // Copy all leaf properties from node to toUpdate
            function recurseUpdate(into: Record<string, any>, from: Record<string, any>) {
                for(const key in from) {
                    if(typeof from[key] === "object" && from[key] !== null) {
                        if(!into[key]) into[key] = {};
                        recurseUpdate(into[key], from[key]);
                    } else if(from[key] !== undefined) {
                        into[key] = from[key];
                    }
                }
            }
            recurseUpdate(toUpdate, node);
            
            return { ...state };
        }

        case "updateCode": {
            const { codeUuid, code } = action.payload;
            if (!state.codes[codeUuid]) return state;
            state.codes[codeUuid] = { ...state.codes[codeUuid], ...code };
            return { ...state };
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
            const parentNode = state.nodes[parentNodeId];
            if (!parentNode) return state;
            
            // Auto-generate node name based on type and existing count
            const existingCases = (parentNode.node as any).cases || [];
            const existingCount = existingCases.length;
            const nodeName = nodeType === "raceCase" 
                ? `RaceCase${existingCount + 1}`
                : `SwitchCase${existingCount + 1}`;
            
            // Create the case node
            const caseNode = nodeType === "raceCase" 
                ? createRaceCaseNode(parentNodeId, caseData?.functionUuid || "", caseData?.isDefault ?? false, state.gameId, nodeName)
                : createSwitchCaseNode(parentNodeId, caseData?.caseValue, caseData?.isDefault ?? false, state.gameId, nodeName);
            
            // Update parent's cases array
            const updatedParentNode = {
                ...parentNode,
                node: {
                    ...parentNode.node,
                    cases: [...(parentNode.node as any).cases, caseNode.nodeId]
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
            if (!parentNode) return state;
            
            // Remove case from parent's cases array
            const updatedCases = (parentNode.node as any).cases.filter((id: string) => id !== caseNodeId);
            const updatedParentNode = {
                ...parentNode,
                node: {
                    ...parentNode.node,
                    cases: updatedCases
                }
            };
            
            // Remove case node from nodes
            const { [caseNodeId]: removed, ...remainingNodes } = state.nodes;
            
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
        
        case "initializeWorkflows": {
            // This is handled in the provider, but we need to ensure workflows are set
            return { ...state };
        }
        
        case "setActiveWorkflow": {
            return { ...state, activeWorkflow: action.payload };
        }
        
        case "toggleWorkflowNodeActive": {
            const { workflowId, nodeId } = action.payload;
            const workflow = state.workflows[workflowId];
            if (!workflow) return state;
            
            const updatedActiveNodes = new Set(workflow.activeWorkflowNodes);
            if (updatedActiveNodes.has(nodeId)) {
                updatedActiveNodes.delete(nodeId);
            } else {
                updatedActiveNodes.add(nodeId);
            }
            
            const updatedWorkflows = {
                ...state.workflows,
                [workflowId]: {
                    ...workflow,
                    activeWorkflowNodes: updatedActiveNodes
                }
            };
            
            return { ...state, workflows: updatedWorkflows };
        }
        
        case "updateNodeName": {
            const { nodeId, nodeName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;
            
            const updatedNode = { ...node, nodeName };
            
            // Also update the nodeName in the node's data if it's a workflow node
            if (["trigger", "receiver", "call", "race", "switch", "raceCase", "switchCase"].includes(node.nodeType)) {
                updatedNode.node = { ...node.node, nodeName };
            }
            
            return {
                ...state,
                nodes: {
                    ...state.nodes,
                    [nodeId]: updatedNode
                }
            };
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
    workflows: Record<string, WorkflowTab>
) {
    const initialState: EditorState = {
        gameId,
        nodes: parsedNodes,
        codes: parsedCodes,
        currentNode: undefined,
        workflows,
        activeWorkflow: undefined,
        saving: false,
        opening: false,
        cameraX: 0,
        cameraY: 0,
        cameraZoom: 1,
        nodeView: "graph" as const,
        activeTab: "basis",
        pinnedWorkflowIds: [],
        error: undefined,
        success: undefined,
        modalOpen: false,
        changeTracker: {
            nodeDeletions: new Set(),
            codeDeletions: new Set(),
            hasUnsavedChanges: false,
        },
        nodeHashes: new Map<string, string>(),
        codeUpdates: new Set<string>(),
        nodeDeletions: new Set<string>(),
    };

    const [state, dispatch] = useReducer(editorReducer, initialState);

    // Initialize node hashes on first load
    const initializedRef = useRef(false);
    if (!initializedRef.current) {
        dispatch({ type: "initializeNodeHashes" });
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
        openNode: (nodeId?: string) => dispatch({ type: "openNode", payload: nodeId }),
        delete: (nodeId: string) => dispatch({ type: "delete", payload: nodeId }),
        closeNode: (nodeId: string) => {
            dispatch({ type: "closeNode", payload: nodeId });
        },
        createBasisNode: (nodeType: BasisNodeType, nodeName: string) => 
            dispatch({ type: "createBasisNode", payload: { nodeType, nodeName } }),
        createWorkflowNode: (nodeType: WorkflowNodeType, then: string | undefined, initiatorId: string, from?: string, insertBetween?: { sourceId: string, targetId: string }, config?: WorkflowNodeConfig) => 
            dispatch({ type: "createWorkflowNode", payload: { nodeType, then, initiatorId, from, insertBetween, config } }),
        createWorkflowInitiator: (nodeType: "trigger" | "receiver", nodeName: string) => 
            dispatch({ type: "createWorkflowInitiator", payload: { nodeType, nodeName } }),
        createActionNode: (basisType: "team" | "display" | "function" | "signal", basisNode: string, actionType: string, initiatorId: string, config?: ActionNodeConfig) => 
            dispatch({ type: "createActionNode", payload: { basisType, basisNode, actionType, initiatorId, config } }),
        updateNode: <T extends NodeType>(nodeId: string, node: RecursivePartial<WorkspaceNode<T>>) => 
            dispatch({ type: "updateNode", payload: { nodeId, node } }),
        updateCode: (codeUuid: string, code: RecursivePartial<WorkspaceCode>) => 
            dispatch({ type: "updateCode", payload: { codeUuid, code: code as WorkspaceCode } }),
        
        // Workflow management actions
        addNodeToWorkflow: (initiatorId: string, nodeId: string) => 
            dispatch({ type: "addNodeToWorkflow", payload: { initiatorId, nodeId } }),
        removeNodeFromWorkflow: (initiatorId: string, nodeId: string) => 
            dispatch({ type: "removeNodeFromWorkflow", payload: { initiatorId, nodeId } }),
        
        // Case node management actions
        createCaseNode: (parentNodeId: string, nodeType: "raceCase" | "switchCase", caseData?: any) =>
            dispatch({ type: "createCaseNode", payload: { parentNodeId, nodeType, caseData } }),
        removeCaseNode: (caseNodeId: string, parentNodeId: string) =>
            dispatch({ type: "removeCaseNode", payload: { caseNodeId, parentNodeId } }),
        
        // Load code asynchronously (only for function nodes)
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
                // Update the code directly since we removed the loaded action
                codeObject.code = code;
                codeObject.initialCode = code;
                callback?.();
            } catch {
                dispatch({ type: "error", payload: "Failed to load file" });
            }
        },
        
        // Workflow actions
        setActiveWorkflow: (workflowId: string) => 
            dispatch({ type: "setActiveWorkflow", payload: workflowId }),
        toggleWorkflowNodeActive: (workflowId: string, nodeId: string) => 
            dispatch({ type: "toggleWorkflowNodeActive", payload: { workflowId, nodeId } }),
        updateNodeName: (nodeId: string, nodeName: string) => 
            dispatch({ type: "updateNodeName", payload: { nodeId, nodeName } }),

        // Workflow tab actions
        pinWorkflow: (initiatorId: string) => 
            dispatch({ type: "pinWorkflow", payload: initiatorId }),
        unpinWorkflow: (initiatorId: string) => 
            dispatch({ type: "unpinWorkflow", payload: initiatorId }),
        togglePinWorkflow: (initiatorId: string) => 
            dispatch({ type: "togglePinWorkflow", payload: initiatorId }),
        deleteWorkflow: (initiatorId: string) => 
            dispatch({ type: "deleteWorkflow", payload: initiatorId }),
        
        // Camera actions
        setCamera: (x: number, y: number, zoom: number) => 
            dispatch({ type: "setCamera", payload: { x, y, zoom } }),
        
        // View actions
        setNodeView: (view: "list" | "graph") => 
            dispatch({ type: "setNodeView", payload: view }),
        
        // Tab actions
        setActiveTab: (tabId: string) => 
            dispatch({ type: "setActiveTab", payload: tabId }),
        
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
            // Check if there are any real changes by comparing current state with original hashes
            // or if there are code updates or node deletions
            if (currentState.codeUpdates.size > 0 || currentState.nodeDeletions.size > 0) {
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
            
            return false;
        },
        clearChanges: () => dispatch({ type: "clearChanges" }),
        markSaved: () => dispatch({ type: "markSaved" }),
        
        // Save changes to server
        saveChanges: async () => {
            const currentState = stateRef.current;
            // Calculate which nodes have changed
            const changedNodes: WorkspaceNode[] = [];
            const currentHashes = new Map<string, string>();
            
            // Get code updates
            const codeUpdates = Array.from(currentState.codeUpdates);
            
            // Create current hashes
            Object.values(currentState.nodes).forEach(node => {
                const nodeData = JSON.stringify(node);
                const hash = createNodeHash(nodeData);
                currentHashes.set(node.nodeId, hash);
                
                // Check if node has changed
                const originalHash = currentState.nodeHashes.get(node.nodeId);
                if(!originalHash) {
                    if("code" in node.node && node.node.code !== null) {
                        codeUpdates.push(node.node.code.uuid);
                    }
                }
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
            
            if (changedNodes.length === 0 && deletions.length === 0 && codeUpdates.length === 0) {
                return; // Nothing to save
            }
            
            try {
                const result = await mutateAsyncRef.current({
                    workspaceId: currentState.gameId,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
                    additions: changedNodes as any,
                    deletions: deletions,
                    codeUpdates: codeUpdates,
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
                    
                    // Update node hashes with current hashes
                    dispatch({ type: "initializeNodeHashes" });
                    dispatch({ type: "clearCodeUpdates" });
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