import { useReducer, useRef, useMemo, useEffect } from "react";
import type { WorkspaceTrigger, WorkspaceClient } from "~/lib/types";
import { getAllCodes, getCodeObject } from "../utils";
import type { EditorAction, EditorState, EditorStateAPI, NodeType, WorkspaceCode, WorkspaceNode } from "./types";
import { addDeletion, createNodeHash } from "./changes";
import { api } from "~/trpc/react";
import { createNode } from "./generate";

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
        
        case "edit": {
            const { codeUuid, code } = action.payload;
            if (!state.codes[codeUuid]) return state;

            state.codes[codeUuid].code = code;
            
            // Add to code updates for save system
            const updatedCodeUpdates = new Set(state.codeUpdates);
            updatedCodeUpdates.add(codeUuid);
            
            return { 
                ...state,
                codeUpdates: updatedCodeUpdates,
            };
        }
        
        case "loaded": {
            const { codeUuid, code } = action.payload;
            const codeObject = state.codes[codeUuid];
            if (!codeObject) return { ...state, error: "File was not found" };
            
            codeObject.code = code;
            codeObject.initialCode = code;
            
            return { ...state };
        }
        
        case "delete": {
            const nodeId = action.payload;
            if (!(nodeId in state.nodes)) return state;
            
            const nodeToDelete = state.nodes[nodeId];
            if (!nodeToDelete) return state;
            
            const updatedNodes = { ...state.nodes };
            delete updatedNodes[nodeId];
            
            // Get all codes associated with the deleted node
            const codesToDelete = getAllCodes(nodeToDelete).map(code => code.uuid);
            
            // Remove the codes from the codes record
            const updatedCodes = { ...state.codes };
            codesToDelete.forEach(codeUuid => {
                delete updatedCodes[codeUuid];
            });
            
            // Remove the node from openNodes
            const updatedOpenNodes = new Set(state.openNodes);
            updatedOpenNodes.delete(nodeId);
            
            // Remove associated codes from openCodes
            const updatedOpenCodes = new Set(state.openCodes);
            codesToDelete.forEach(codeUuid => {
                updatedOpenCodes.delete(codeUuid);
            });
            
            // Clear currentNode if it was the deleted node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = undefined;
            }
            
            // Clear currentCode if it was one of the deleted codes
            let updatedCurrentCode = state.currentCode;
            if (state.currentCode && codesToDelete.includes(state.currentCode.uuid)) {
                updatedCurrentCode = undefined;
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
            
            return { 
                ...state, 
                nodes: updatedNodes, 
                codes: updatedCodes,
                openNodes: updatedOpenNodes,
                openCodes: updatedOpenCodes,
                currentNode: updatedCurrentNode,
                currentCode: updatedCurrentCode,
                changeTracker: updatedChangeTracker,
                nodeDeletions: updatedNodeDeletions,
            };
        }
        
        case "createNode": {
            const { nodeType, nodeName } = action.payload;
            
            // Create the new node based on type
            const { node, codes } = createNode(nodeType, nodeName, state.gameId);
            if(!node) return state;
            
            const openNodes = new Set(state.openNodes);
            openNodes.add(node.nodeId);
            const openCodes = new Set(state.openCodes);
            codes.forEach(code => openCodes.add(code.uuid));
            
            return { 
                ...state, 
                nodes: { ...state.nodes, [node.nodeId]: node }, 
                codes: { ...state.codes, ...Object.fromEntries(codes.map(code => [code.uuid, code])) },
                openNodes,
                openCodes,
                currentNode: node,
                currentCode: codes[0],
            };
        }
        
        case "openNode": {
            const nodeId = action.payload;
            const node = nodeId 
                ? state.nodes[nodeId]
                : state.nodes[Object.keys(state.nodes)[0] ?? ""];

            if (!node) return { ...state, error: "No nodes found" };

            state.openNodes.add(node.nodeId);

            const openCodes = Array.from(state.openCodes).filter(uuid => state.codes[uuid]?.persistent);
            state.openCodes.clear();
            openCodes.forEach(uuid => state.openCodes.add(uuid));
            getAllCodes(node).forEach(({ uuid }) => state.openCodes.add(uuid));

            // Set the current code to the first code of the opened node
            const nodeCodes = getAllCodes(node);
            const firstCodeUuid = nodeCodes[0]?.uuid;
            const firstCode = firstCodeUuid ? state.codes[firstCodeUuid] : undefined;

            return { 
                ...state, 
                currentNode: node,
                currentCode: firstCode
            };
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
        
        case "closeNode": {
            const nodeId = action.payload;
            if (!state.nodes[nodeId]) return state;
            
            const nodeToClose = state.nodes[nodeId];
            if (!nodeToClose) return state;
            
            // Remove the node from openNodes
            const updatedOpenNodes = new Set(state.openNodes);
            updatedOpenNodes.delete(nodeId);
            
            // Get all codes associated with the closed node
            const codesToClose = getAllCodes(nodeToClose).map(code => code.uuid);
            
            // Remove associated codes from openCodes
            const updatedOpenCodes = new Set(state.openCodes);
            codesToClose.forEach(codeUuid => {
                updatedOpenCodes.delete(codeUuid);
            });
            
            // Clear currentNode if it was the closed node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = undefined;
            }
            
            // Clear currentCode if it was one of the closed codes
            let updatedCurrentCode = state.currentCode;
            if (state.currentCode && codesToClose.includes(state.currentCode.uuid)) {
                updatedCurrentCode = undefined;
            }
            
            return { 
                ...state, 
                openNodes: updatedOpenNodes,
                openCodes: updatedOpenCodes,
                currentNode: updatedCurrentNode,
                currentCode: updatedCurrentCode,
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
        
        case "setActiveTab":
            return { ...state, activeTab: action.payload };
        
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

        case "updateTriggerThen": {
            const { nodeId, then } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            // Update the then field
            (node.node as WorkspaceTrigger).then = then;

            return { ...state };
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
            // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access
            (node.node as any).parameters = parameters;

            return { ...state };
        }
        
        case "updateSignalTypeString": {
            const { nodeId, typeString } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "signal") return state;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access
            (node.node as any).typeString = typeString;

            return { ...state };
        }
        
        case "updateSchema": {
            const { nodeId, schema } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "team") return state;

            // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access
            (node.node as any).schema = schema;

            return { ...state };
        }
        
        
        case "addCodeReference": {
            const { codeUuid, nodeId } = action.payload;

            // Verify that the code and node exist
            const codeObject = state.codes[codeUuid];
            if(!codeObject) return state;
            const nodeObject = state.nodes[codeObject.fromNode];
            if(!nodeObject) return state;

            // Add the reference to the WorkspaceCode and WorkspaceNode objects
            codeObject.references = [...codeObject.references, nodeId];
            const codeInNode = getCodeObject(codeUuid, [nodeObject]);
            if(!codeInNode) return { ...state };
            codeInNode.references = [...codeInNode.references, nodeId]; 

            return { ...state };
        }
        
        case "removeCodeReference": {
            const { codeUuid, nodeId } = action.payload;

            // Verify that the code and node exist
            const codeObject = state.codes[codeUuid];
            if(!codeObject) return state;
            const nodeObject = state.nodes[codeObject.fromNode];
            if(!nodeObject) return state;

            // Remove the reference from the WorkspaceCode and WorkspaceNode objects
            codeObject.references = codeObject.references.filter(ref => ref !== nodeId);

            const codeInNode = getCodeObject(codeUuid, [nodeObject]);
            if(!codeInNode) return { ...state };
            codeInNode.references = codeInNode.references.filter(ref => ref !== nodeId);

            return { ...state };
        }
        
        case "updateCodeAsync": {
            const { codeUuid, async } = action.payload;

            // Verify that the code exists
            const codeObject = state.codes[codeUuid];
            if(!codeObject) return state;
            const nodeObject = state.nodes[codeObject.fromNode];
            if(!nodeObject) return state;

            // Update the async property in the WorkspaceCode and WorkspaceNode objects
            codeObject.async = async;

            const codeInNode = getCodeObject(codeUuid, [nodeObject]);
            if(!codeInNode) return { ...state };
            codeInNode.async = async;

            // Add to code updates for save system
            const updatedCodeUpdates = new Set(state.codeUpdates);
            updatedCodeUpdates.add(codeUuid);

            return { 
                ...state,
                codeUpdates: updatedCodeUpdates,
            };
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
        
        case "updateNodeName": {
            const { nodeId, nodeName } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;
            
            // Deep clone the node and update the name
            const updatedNode = { ...node, nodeName };
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            
            // Update currentNode if it's the same node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = updatedNode;
            }
            
            return {
                ...state,
                nodes: updatedNodes,
                currentNode: updatedCurrentNode,
            };
        }
        
        case "updateNode": {
            const { nodeId, node } = action.payload;
            if (!state.nodes[nodeId]) return state;
            
            const updatedNodes = { ...state.nodes, [nodeId]: node };
            
            // Update currentNode if it's the same node
            let updatedCurrentNode = state.currentNode;
            if (state.currentNode?.nodeId === nodeId) {
                updatedCurrentNode = node;
            }
            
            return {
                ...state,
                nodes: updatedNodes,
                currentNode: updatedCurrentNode,
            };
        }
        
        case "updateClientController": {
            const { nodeId, controller } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "client") return state;
                
            const client = node.node as WorkspaceClient;
            client.controller = controller;
            
            return { ...state };
        }
        
        case "updateClientSchema": {
            const { nodeId, schema } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "client") return state;
                
            const client = node.node as WorkspaceClient;
            client.schema = schema;
            
            return { ...state };
        }
        
        case "updateNodeThen": {
            const { nodeId, then } = action.payload;
            const node = state.nodes[nodeId];
            if (!node) return state;
            
            // Update the then field for workflow nodes
            if (node.nodeType === "trigger") {
                (node.node as WorkspaceTrigger).then = then;
            } else if (node.nodeType === "call") {
                (node.node as any).then = then;
            }
            
            return { ...state };
        }
        
        case "updateNodeConnection": {
            const { sourceNodeId, targetNodeId } = action.payload;
            const sourceNode = state.nodes[sourceNodeId];
            if (!sourceNode) return state;
            
            // Update the then field for workflow nodes
            if (sourceNode.nodeType === "trigger") {
                (sourceNode.node as WorkspaceTrigger).then = targetNodeId;
            } else if (sourceNode.nodeType === "call") {
                (sourceNode.node as any).then = targetNodeId;
            } else if (sourceNode.nodeType === "receiver") {
                (sourceNode.node as any).then = targetNodeId;
            }
            
            return { ...state };
        }
        
        case "updateRaceFunction": {
            const { raceNodeId, functionIndex, actionUuid } = action.payload;
            const raceNode = state.nodes[raceNodeId];
            if (!raceNode || raceNode.nodeType !== "race") return state;
            
            const updatedRaceNode = { ...raceNode };
            const raceNodeData = updatedRaceNode.node as any;
            if (raceNodeData.functions && raceNodeData.functions[functionIndex]) {
                raceNodeData.functions[functionIndex].actionUuid = actionUuid;
            }
            
            const updatedRaceNodes = { ...state.nodes, [raceNodeId]: updatedRaceNode };
            return { ...state, nodes: updatedRaceNodes };
        }
        
        case "updateSwitchCase": {
            const { switchNodeId, caseIndex, caseActionUuid } = action.payload;
            const switchNode = state.nodes[switchNodeId];
            if (!switchNode || switchNode.nodeType !== "switch") return state;
            
            const updatedSwitchNode = { ...switchNode };
            const switchNodeData = updatedSwitchNode.node as any;
            if (switchNodeData.cases && switchNodeData.cases[caseIndex]) {
                switchNodeData.cases[caseIndex].actionUuid = caseActionUuid;
            }
            
            const updatedSwitchNodes = { ...state.nodes, [switchNodeId]: updatedSwitchNode };
            return { ...state, nodes: updatedSwitchNodes };
        }
        
        case "updateSwitchDefault": {
            const { switchNodeIdDefault, defaultActionUuid } = action.payload;
            const switchNodeDefault = state.nodes[switchNodeIdDefault];
            if (!switchNodeDefault || switchNodeDefault.nodeType !== "switch") return state;
            
            const updatedSwitchNodeDefault = { ...switchNodeDefault };
            const switchNodeDataDefault = updatedSwitchNodeDefault.node as any;
            switchNodeDataDefault.defaultAction = defaultActionUuid;
            
            const updatedSwitchNodesDefault = { ...state.nodes, [switchNodeIdDefault]: updatedSwitchNodeDefault };
            return { ...state, nodes: updatedSwitchNodesDefault };
        }
        
        case "updateTriggerContext": {
            const { nodeId, context } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "trigger") return state;
            
            const updatedNode = { ...node };
            const triggerNode = updatedNode.node as any;
            triggerNode.context = context;
            
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            return { ...state, nodes: updatedNodes };
        }
        
        case "updateReceiverContext": {
            const { nodeId, context } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "receiver") return state;
            
            const updatedNode = { ...node };
            const receiverNode = updatedNode.node as any;
            receiverNode.context = context;
            
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            return { ...state, nodes: updatedNodes };
        }
        
        case "updateCallContext": {
            const { nodeId, context } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "call") return state;
            
            const updatedNode = { ...node };
            const callNode = updatedNode.node as any;
            callNode.context = context;
            
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            return { ...state, nodes: updatedNodes };
        }
        
        case "updateRaceContext": {
            const { nodeId, context } = action.payload;
            const node = state.nodes[nodeId];
            if (!node || node.nodeType !== "race") return state;
            
            const updatedNode = { ...node };
            const raceNode = updatedNode.node as any;
            raceNode.context = context;
            
            const updatedNodes = { ...state.nodes, [nodeId]: updatedNode };
            return { ...state, nodes: updatedNodes };
        }
        
        case "addNodeToWorkflow": {
            const { initiatorId, nodeId } = action.payload;
            const initiatorNode = state.nodes[initiatorId];
            if (!initiatorNode || !["trigger", "receiver"].includes(initiatorNode.nodeType)) return state;
            
            const updatedNode = { ...initiatorNode };
            const nodeData = updatedNode.node as any;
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
            const nodeData = updatedNode.node as any;
            if (nodeData.workflowNodes) {
                nodeData.workflowNodes = nodeData.workflowNodes.filter((id: string) => id !== nodeId);
            }
            
            const updatedNodes = { ...state.nodes, [initiatorId]: updatedNode };
            return { ...state, nodes: updatedNodes };
        }
        
        default:
            return state;
    }
}

// Custom hook that provides class-like API
export function useEditorState(
    parsedNodes: Record<string, WorkspaceNode>,
    parsedCodes: Record<string, WorkspaceCode>,
    gameId: number
) {
    const initialState: EditorState = {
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
        nodeView: "graph" as const,
        activeTab: "basis",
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
            // Note: This will use the current state at the time of execution
            // If you need to access current state, use getState() instead
        },
        createNode: (nodeType: Exclude<NodeType, "client">, nodeName: string) => 
            dispatch({ type: "createNode", payload: { nodeType, nodeName } }),
        updateNodeName: (nodeId: string, nodeName: string) => 
            dispatch({ type: "updateNodeName", payload: { nodeId, nodeName } }),
        updateNode: (nodeId: string, node: WorkspaceNode) => 
            dispatch({ type: "updateNode", payload: { nodeId, node } }),
        updateClientController: (nodeId: string, controller: string[]) => 
            dispatch({ type: "updateClientController", payload: { nodeId, controller } }),
        updateClientSchema: (nodeId: string, schema: string | undefined) => 
            dispatch({ type: "updateClientSchema", payload: { nodeId, schema } }),
        
        // Workflow node actions
        updateTriggerThen: (nodeId: string, then: string | undefined) => 
            dispatch({ type: "updateTriggerThen", payload: { nodeId, then } }),
        updateNodeThen: (nodeId: string, then: string | undefined) => 
            dispatch({ type: "updateNodeThen", payload: { nodeId, then } }),
        updateNodeConnection: (sourceNodeId: string, targetNodeId: string | undefined) => 
            dispatch({ type: "updateNodeConnection", payload: { sourceNodeId, targetNodeId } }),
        updateRaceFunction: (raceNodeId: string, functionIndex: number, actionUuid: string | undefined) => 
            dispatch({ type: "updateRaceFunction", payload: { raceNodeId, functionIndex, actionUuid } }),
        updateSwitchCase: (switchNodeId: string, caseIndex: number, caseActionUuid: string | undefined) => 
            dispatch({ type: "updateSwitchCase", payload: { switchNodeId, caseIndex, caseActionUuid } }),
        updateSwitchDefault: (switchNodeId: string, defaultActionUuid: string | undefined) => 
            dispatch({ type: "updateSwitchDefault", payload: { switchNodeIdDefault: switchNodeId, defaultActionUuid } }),
        
        // Context block actions
        updateTriggerContext: (nodeId: string, context: { name: string; type: string } | undefined) => 
            dispatch({ type: "updateTriggerContext", payload: { nodeId, context } }),
        updateReceiverContext: (nodeId: string, context: { name: string; type: string }) => 
            dispatch({ type: "updateReceiverContext", payload: { nodeId, context } }),
        updateCallContext: (nodeId: string, context: { name: string; type: string }) => 
            dispatch({ type: "updateCallContext", payload: { nodeId, context } }),
        updateRaceContext: (nodeId: string, context: { name: string; type: string }) => 
            dispatch({ type: "updateRaceContext", payload: { nodeId, context } }),
        
        // Workflow management actions
        addNodeToWorkflow: (initiatorId: string, nodeId: string) => 
            dispatch({ type: "addNodeToWorkflow", payload: { initiatorId, nodeId } }),
        removeNodeFromWorkflow: (initiatorId: string, nodeId: string) => 
            dispatch({ type: "removeNodeFromWorkflow", payload: { initiatorId, nodeId } }),
        
        // Code actions
        edit: (codeUuid: string, code: string) => 
            dispatch({ type: "edit", payload: { codeUuid, code } }),
        
        openCode: (codeUuid: string) => {
            // Request a new frame to ensure state is updated (specifically for newly created nodes)
            requestAnimationFrame(() => {
                const currentState = stateRef.current;
                const codeObject = currentState.codes[codeUuid];
                if (!codeObject) {
                    dispatch({ type: "error", payload: "File was not found" });
                    return;
                }
                
                if (codeObject.code !== null) {
                    dispatch({ type: "openCode", payload: codeUuid });
                    return;
                }
                
                // Load the code asynchronously
                fetch(codeObject.url)
                    .then(response => response.text())
                    .then(code => {
                        dispatch({ type: "loaded", payload: { codeUuid, code } });
                        dispatch({ type: "openCode", payload: codeUuid });
                    })
                    .catch(() => {
                        dispatch({ type: "error", payload: "Failed to load file" });
                    });
            });
        },
        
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
                dispatch({ type: "loaded", payload: { codeUuid, code } });
                callback?.();
            } catch {
                dispatch({ type: "error", payload: "Failed to load file" });
            }
        },
        
        // Camera actions
        setCamera: (x: number, y: number, zoom: number) => 
            dispatch({ type: "setCamera", payload: { x, y, zoom } }),
        
        // View actions
        setNodeView: (view: "list" | "graph" | "table") => 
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
        
        // Persist actions
        persist: (codeUuid: string) => dispatch({ type: "persist", payload: codeUuid }),

        // Function actions
        updateFunctionParameters: (nodeId: string, parameters: { name: string; typeString: string }[]) => {
            dispatch({ type: "updateFunctionParameters", payload: { nodeId, parameters } });
        },
        
        // Signal actions
        updateSignalTypeString: (nodeId: string, typeString: string) => {
            dispatch({ type: "updateSignalTypeString", payload: { nodeId, typeString } });
        },
        
        // Team actions
        updateSchema: (nodeId: string, schema: string | undefined) => {
            dispatch({ type: "updateSchema", payload: { nodeId, schema } });
        },
        
        // Reference actions
        addCodeReference: (codeUuid: string, nodeId: string) => {
            dispatch({ type: "addCodeReference", payload: { codeUuid, nodeId } });
        },
        removeCodeReference: (codeUuid: string, nodeId: string) => {
            dispatch({ type: "removeCodeReference", payload: { codeUuid, nodeId } });
        },
        
        // Code async actions
        updateCodeAsync: (codeUuid: string, async: boolean) => {
            dispatch({ type: "updateCodeAsync", payload: { codeUuid, async } });
        },
        
        // Change tracking methods
        getChanges: () => {
            // No longer needed - changes are calculated at save time
            return [];
        },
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
                    getAllCodes(node).forEach(code => codeUpdates.push(code.uuid));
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